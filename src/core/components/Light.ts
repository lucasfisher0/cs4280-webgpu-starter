import {Vec2} from "@/core/math/Vec2.ts";
import {Vec3} from "@/core/math/Vec3.ts";
import {Vec4} from "@/core/math/Vec4.ts";
import {Mat4} from "@/core/math/Mat4.ts";
import * as Transforms from "@/core/math/Transforms.ts"
import {Ray, HitRecord} from "@/core/math/Ray.ts";
import {SceneNode, type SceneNodeDescriptor} from "@/core/scenegraph/SceneNode.ts";
import {FColor} from "@/core/Color.ts";

export type LightType = "point" | "directional" | "spot";
export interface LightNodeDescriptor extends SceneNodeDescriptor {
  color?: FColor;
  type?: LightType;
  radius?: number;
  innerCutoff?: number;
  outerCutoff?: number;
}

export abstract class Light extends SceneNode {
  color: FColor;
  type: LightType;

  radius: number;
  innerCutoff: number; // Inner cone angle (Spotlight)
  outerCutoff: number; // Outer cone angle (Spotlight)

  constructor(desc: LightNodeDescriptor) {
    super(desc);
    this.color = desc.color ?? new FColor(1.0, 1.0, 1.0, 0.8);
    this.type = desc.type ?? "point";
    this.radius = desc.radius ?? 5.0;
    this.innerCutoff = desc.innerCutoff ?? 500;
    this.outerCutoff = desc.outerCutoff ?? 500;
  }
}

/*
struct SpotLight {
    position: vec3<f32>,
    innerCutoff: f32,      // cos(innerAngle)
    direction: vec3<f32>,
    outerCutoff: f32,      // cos(outerAngle)
    color: vec3<f32>,
    intensity: f32,
    range: f32,            // or constant/linear/quadratic factors
};
 */


/*
class PointLight, subclass of Light
  Color I;  Vec3 p                                  // intensity, position
  Color illuminate(Ray ray, HitRecord hrec)
    Vec3  x = ray.evaluate(hrec.t)
    real  r = ‖p − x‖                              // distance to the light
    Vec3  l = (p − x) / r
    Vec3  v = −ray.d / ‖ray.d‖
    Color E = max(0, hrec.n · l) I / r²            // irradiance (Module 05)
    Color k = hrec.s.material.evaluate(l, v, hrec.n)   // reflectance: R/π + k_s max(0, n·h)^p
    return k E

function shade-ray(Ray ray, real t0, real t1)
  HitRecord rec = scene.hit(ray, t0, t1)
  if rec.t < ∞ then
    Color c = 0
    for light in scene.lights do
      c = c + light.illuminate(ray, rec)
    return c
  else
    return background-color

    // Shadows: page 34
    HitRecord srec = scene.hit(Ray(x, l), ε, r)     // ε, not 0: avoid hitting x's own surface
    if srec.t < ∞ then return 0                      // blocked: in shadow
    else  ... normal illumination ...
 */
