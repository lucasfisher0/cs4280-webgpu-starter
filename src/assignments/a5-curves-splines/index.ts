import {initializeWebGPU, FColor, animate} from "./webgpu.ts";
import {SceneNode} from "@/core/scenegraph/SceneNode.ts";
import shaderCode from "./shaders.wgsl?raw";
import {GUI, Controller} from "lil-gui";

import {Vec2} from "@/core/math/Vec2.ts";
import {Vec3} from "@/core/math/Vec3.ts";
import {Vec4} from "@/core/math/Vec4.ts";
import {Mat4} from "@/core/math/Mat4.ts";
import * as Transforms from "@/core/math/Transforms.ts";
import {InputManager} from "@/core/InputManager.ts";
import {Camera} from "@/core/components/Camera.ts";
import {parseMTL, DEFAULT_MATERIAL, parseOBJ} from "@/core/assets/Wavefront.ts";
import {WavefrontMesh} from "@/core/assets/WavefrontMesh.ts";
import {SplineNode} from "@/core/components/SplineNode.ts";

enum Mode {
  DESIGN = 0,
  DRIVE = 1
}

const state = {
  mode: Mode.DESIGN,
  camHeight: 15,
};

//#region GUI
const gui = new GUI();
gui.add({callback: () => state.mode = Mode.DESIGN}, "callback").name("Design Mode");
gui.add({callback: () => state.mode = Mode.DRIVE}, "callback").name("Drive Mode");
//#endregion

async function loadCar(device: GPUDevice): Promise<WavefrontMesh> {
  const path = new URL('/obj/car.obj', import.meta.url);
  return await WavefrontMesh.fromFile(device, path);
}

async function init() {
  try {
    const {canvas, device, context, format} = await initializeWebGPU('gpu-canvas');

    //#region SCENE
    const scene = new SceneNode({name: "root"});
    const designCamera = new Camera({
      name: "Design Camera",
      canvasId: "gpu-canvas",
      lockMovement: true,
      lockRotation: true,
      clipNear: 0.1,
      clipFar: 20,
    }).addToNode(scene);
    designCamera.transform.translation = new Vec3(0, 10, 0);
    designCamera.transform.rotation = new Vec3(-Math.PI / 2, 0, 0);
    // designCamera.tetherRotation = new Vec3(0, Math.PI / 2, 0);

    const splineNode = new SplineNode(device, format, {
      name: "SplineNode"}
    ).addToNode(scene);
    //#endregion

    const car = await loadCar(device);

    animate(
      canvas,
      device,
      context,
      "fps-label",
      null,
      (renderPass: GPURenderPassEncoder, dt: number, aspect: number, time: number) => {

        const camWidth = state.camHeight * aspect;
        designCamera.orthoBound = {
          width:  new Vec2(camWidth * -1, camWidth),
          height: new Vec2(state.camHeight * -1, state.camHeight),
        };
        designCamera.projection = "orthographic";

        // Scene: Tick nodes and update transforms
        scene.traverse((node, parent) => {
          node.tick(dt);
          if (parent)
            node.updateWorldTransform(parent.transform.worldTransform);
        });

        // Draw Splines first
        splineNode.draw(renderPass);

        WavefrontMesh.prepareDraw(device);
        car.draw(device.queue, renderPass);
      });
  } catch (error) {
    console.error("WebGPU Initialization Error:", error);
    const statusElem = document.getElementById("status");
    if (statusElem && error instanceof Error)
      statusElem.textContent = "WebGPU Initialization Error:\n" + error.message;
  }
}

window.addEventListener('DOMContentLoaded', init);
window.addEventListener("onkeydown", (e) => InputManager.handleKeyDown(e as KeyboardEvent));
window.addEventListener("onkeyup", (e) => InputManager.handleKeyUp(e as KeyboardEvent));
