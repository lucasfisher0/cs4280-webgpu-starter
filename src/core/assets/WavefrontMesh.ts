import {Vec2} from "@/core/math/Vec2.ts";
import {Vec3} from "@/core/math/Vec3.ts";
import {Vec4} from "@/core/math/Vec4.ts";
import {Mat4} from "@/core/math/Mat4.ts";
import * as Transforms from "@/core/math/Transforms.ts";
import {Mesh} from "@/core/render/Mesh.ts";
import {createBuffer} from "@/lib/webgpu";
import {DEFAULT_MATERIAL, parseMTL, parseOBJ, type WavefrontMaterial} from "@/core/assets/Wavefront.ts";
import shaderCode from "@/core/shaders/wavefront.wgsl?raw";
import {Camera} from "@/core/components/Camera.ts";

const SCENE_UNIFORM_SIZE = 36 * 4;
const INSTANCE_UNIFORM_SIZE = 44 * 4;

export class WavefrontMesh extends Mesh {
  static initialized: boolean = false;
  static sceneGroupLayout: GPUBindGroupLayout;
  static sceneGroup?: GPUBindGroup;
  static sceneBuffer: GPUBuffer;
  static sceneLightBuffer: GPUBuffer;
  static instanceGroupLayout: GPUBindGroup;
  static meshPipeline: GPURenderPipeline;

  instanceBuffer: GPUBuffer;
  instanceGroup: GPUBindGroup;
  instanceTexture?: GPUTexture;
  instanceSampler?: GPUSampler;
  modelMatrix: Mat4 = Mat4.Identity();

  materials: Record<string, WavefrontMaterial> = {};
  materialIndices: Record<number, string> = {};

  constructor(device: GPUDevice, vertexBuffer: GPUBuffer, indexBuffer?: GPUBuffer, materials?: Record<string, WavefrontMaterial>, materialIndices?: Record<number, string>) {
    super(vertexBuffer, indexBuffer);
    this.materials = materials ?? {"default": DEFAULT_MATERIAL};
    this.materialIndices = materialIndices ?? {0: "default"};

    if (!WavefrontMesh.initialized) {
      WavefrontMesh.sceneGroupLayout = device.createBindGroupLayout({
        entries: [
          { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
          { binding: 1, visibility: GPUShaderStage.FRAGMENT, buffer: { type: 'read-only-storage' } }
        ]
      });
      WavefrontMesh.instanceGroupLayout = device.createBindGroupLayout({
        entries: [
          { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
          { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: {} },
          { binding: 2, visibility: GPUShaderStage.FRAGMENT, sampler: {} },
        ]
      });

      const format = navigator.gpu.getPreferredCanvasFormat();
      const shaderModule = device.createShaderModule({ label: "wavefront-shaders", code: shaderCode });
      const layout = device.createPipelineLayout({ bindGroupLayouts: [WavefrontMesh.sceneGroupLayout, WavefrontMesh.instanceGroupLayout] });
      WavefrontMesh.meshPipeline = device.createRenderPipeline({
        label: "wavefront",
        layout,
        vertex: {
          module: shaderModule,
          entryPoint: "vertexMain",
          buffers: [{
            arrayStride: 32,
            attributes: [
              { shaderLocation: 0, offset: 0, format: 'float32x3' },  // position
              { shaderLocation: 1, offset: 12, format: 'float32x3' }, // normal
              { shaderLocation: 2, offset: 24, format: 'float32x2' }  // uv
            ]
          }]},
        fragment: { module: shaderModule, entryPoint: "fragmentMain", targets: [{ format }] },
        depthStencil: { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'always' }
      });
    }

    this.instanceBuffer = device.createBuffer({
      size: INSTANCE_UNIFORM_SIZE,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    })

    this.instanceTexture = device.createTexture({
      size: [128, 128],
      format: 'rgba8unorm',
      // copyExternalImageToTexture requires RENDER_ATTACHMENT too
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT,
    });

    this.instanceSampler = device.createSampler({
      magFilter: 'linear',
      minFilter: 'linear',
      addressModeU: 'repeat',
    });

    this.instanceGroup = device.createBindGroup({
      label: "wavefront-instance",
      layout: WavefrontMesh.instanceGroupLayout,
      entries: [
        { binding: 0, resource: { buffer: this.instanceBuffer} },
        { binding: 1, resource: this.instanceTexture.createView() },
        { binding: 2, resource: this.instanceSampler },
      ]
    })
  }

  static async fromFile(device: GPUDevice, path: URL) {
    const pathDirectory = path.pathname.substring(0, path.pathname.lastIndexOf('/') + 1);
    console.log(`Loading mesh from file: ${path}`);
    const file = await fetch(path);
    const fileStr = await file.text();

    let { positions, texcoords, normals, triangles, materialLibraries } = parseOBJ(fileStr);

    let vertexData: number[] = [];
    let materialIndices: Record<number, string> = {};
    let currentMaterial: string | null = null;
    for (const [i, t] of triangles.entries()) {
      if (t.material != currentMaterial) {
        currentMaterial = t.material ?? "default";
        materialIndices[i] = currentMaterial;
      }

      t.corners.forEach((corner) => {
        vertexData.push(...[...positions[corner.p]!.toArray(), 0]);
        if (corner.n) vertexData.push(...[...normals[corner.n]!.toArray(), 0]);
        if (corner.t) vertexData.push(...texcoords[corner.t]!.toArray());
      });
    }

    let materials: Record<string, WavefrontMaterial> = { "default": DEFAULT_MATERIAL };
    for (const mFileName of materialLibraries) {
      const mPath = new URL(pathDirectory + mFileName, import.meta.url);
      const mFile = await fetch(mPath);
      const mStr = await mFile.text();
      materials = {...materials, ...parseMTL(mStr)};
    }

    const vertexBuffer = createBuffer(device, new Float32Array(vertexData), GPUBufferUsage.VERTEX);
    return new WavefrontMesh(device, vertexBuffer, undefined, materials, materialIndices);
  }

  /** Writes the scene uniform data for the Wavefront Mesh pipelines. Call once per frame before drawing Wavefront Meshes. */
  static prepareDraw(device: GPUDevice) {
    const dat = new Float32Array(SCENE_UNIFORM_SIZE / 4);
    this.sceneBuffer ??= device.createBuffer({
      label: "wavefront-scene-buffer",
      size: SCENE_UNIFORM_SIZE,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    });

    const view = Camera.activeCamera.getViewMatrix();
    const proj = Camera.activeCamera.getProjection();
    const eye = Camera.activeCamera.transform.worldTransform.position();

    dat.set(view.toArray(), 0);
    dat.set(proj.toArray(), 16);
    dat.set(eye.toArray(), 32);
    device.queue.writeBuffer(WavefrontMesh.sceneBuffer, 0, dat);

    const maxLights = 1;
    const BYTES_PER_LIGHT = 8 * 4;
    WavefrontMesh.sceneLightBuffer ??= device.createBuffer({
      label: 'Light Storage Buffer',
      size: maxLights * BYTES_PER_LIGHT,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    });

    const lightData = new Float32Array(maxLights * BYTES_PER_LIGHT / 4); // initializes to zeroes
    device.queue.writeBuffer(WavefrontMesh.sceneLightBuffer, 0, lightData);
    WavefrontMesh.sceneGroup ??= device.createBindGroup({
      label: "wavefront-scene",
      layout: WavefrontMesh.sceneGroupLayout,
      entries: [
        { binding: 0, resource: {buffer: WavefrontMesh.sceneBuffer } },
        { binding: 1, resource: {buffer: WavefrontMesh.sceneLightBuffer } }
      ]
    });
  }

  override draw(queue: GPUQueue, pass: GPURenderPassEncoder, slot: number = 0)
  {
    const uniformData = new ArrayBuffer(INSTANCE_UNIFORM_SIZE);
    const f32 = new Float32Array(uniformData);
    const u32 = new Uint32Array(uniformData);


    const model = this.modelMatrix;
    const normal = this.modelMatrix.invert().transpose();
    f32.set(model.toArray(), 0);
    f32.set(normal.toArray(), 16);
    queue.writeBuffer(this.instanceBuffer, 0, uniformData, 0, 128);


    pass.setPipeline(WavefrontMesh.meshPipeline);
    pass.setBindGroup(0, WavefrontMesh.sceneGroup!);
    pass.setBindGroup(1, this.instanceGroup);
    pass.setVertexBuffer(slot, this.vertexBuffer);

    const setMaterial = (name: string) => {
      const hasDiffuseTexture = this.materials[name]?.maps[name] instanceof GPUTexture;
      f32.set(this.materials[name]!.Ka.toArray(), 32);
      f32.set([...this.materials[name]!.Kd.toArray(), Number(hasDiffuseTexture)], 36);
      f32.set(this.materials[name]!.Ks.toArray(), 40);
      f32.set([this.materials[name]!.Ns], 43);
      queue.writeBuffer(this.instanceBuffer, 128, uniformData, 128, 48);

      if (hasDiffuseTexture) {
        const tex = this.materials[name]!.maps[name]! as GPUTexture;
        // requires recreating the bind group :(
        // queue.writeTexture()
      }
    }

    setMaterial("default");

    const FLOATS_PER_VERTEX = 4 + 4 + 2;
    const LENGTH = this.vertexBuffer.size / (FLOATS_PER_VERTEX * 4);
    const PREVIOUS = 0;
    for (let i = 0; i < LENGTH; i++) {
      const newMaterial = this.materialIndices[i];
      if (newMaterial != undefined) {
        setMaterial(newMaterial);
        if (i != PREVIOUS)
          pass.draw(i - PREVIOUS, undefined, PREVIOUS);
      }
    }
    pass.draw(LENGTH - PREVIOUS, undefined, PREVIOUS);
  }
}
