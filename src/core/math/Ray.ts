import {Vec2} from "@/core/math/Vec2.ts";
import {Vec3} from "@/core/math/Vec3.ts";
import {Vec4} from "@/core/math/Vec4.ts";
import {Mat4} from "@/core/math/Mat4.ts";
import * as Transforms from "@/core/math/Transforms.ts"
import {type Shape} from "@/core/physics/Shape.ts"

export class Ray {
  origin: Vec3;
  direction: Vec3;
  length: number;

  constructor(origin: Vec3, direction: Vec3, length?: number) {
    this.origin = origin;
    this.direction = direction.normalize();
    this.length = length ?? direction.length();
  }

  evaluate(t: number) {
    const endPoint = Vec3.scale(this.direction, t);
    return Vec3.add(this.origin, endPoint);
  }
}

export class HitRecord {
  shape: Shape | null;
  t: number;
  position: Vec3;
  normal: Vec3;

  constructor(s: Shape | null, t: number | null, position: Vec3 | null, normal: Vec3 | null) {
    this.shape = s;
    this.t = t ?? Infinity;
    this.position = position ?? Vec3.Zero();
    this.normal = normal ?? Vec3.Zero();
  }
}
