import {Vec2} from "@/core/math/Vec2.ts";
import {Vec3} from "@/core/math/Vec3.ts";
import {Vec4} from "@/core/math/Vec4.ts";
import {Mat4} from "@/core/math/Mat4.ts";
import * as Transforms from "@/core/math/Transforms.ts"
import {Ray, HitRecord} from "@/core/math/Ray"
import {Box} from "@/core/physics/Box.ts";

export interface BoundingBox {
  min: Vec3;
  max: Vec3;
}

/** Returns a bounding box for a given set of points. **/
export function getBounds(p: Vec3[]): BoundingBox {
  let out = {min: new Vec3(Infinity), max: new Vec3(-Infinity)};
  p.forEach(v => {
    // Minimum
    out.min.x = Math.min(out.min.x, v.x);
    out.min.y = Math.min(out.min.y, v.y);
    out.min.z = Math.min(out.min.z, v.z);

    // Maximum
    out.max.x = Math.max(out.max.x, v.x);
    out.max.y = Math.max(out.max.y, v.y);
    out.max.z = Math.max(out.max.z, v.z);
  });
  return out;
}

export abstract class Shape {
  abstract getBounds(): Box;
  abstract hit(ray: Ray, t0: number, t1: number): HitRecord | Array<HitRecord> | null;
  ka: (this: Shape, x: Vec3, n: Vec3) => Vec3 = (x, n) => { return this.kd(x, n).scale(0.5); };  // Ambient
  kd: (this: Shape, x: Vec3, n: Vec3) => Vec3 = (x, n) => { return new Vec3(0.5, 0.5, 0.5); };  // Diffuse
  ks: (this: Shape, x: Vec3, n: Vec3) => Vec3 = (x, n) => { return new Vec3(0.05, 0.05, 0.05); };  // Specular
  ns: number = 8;                                   // Shininess
  rho: number = 0;                                  // Reflectivity
}
