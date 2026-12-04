import * as JSVec3 from "@/lib/math/vec3";

export class Vec3 {
  x: number;
  y: number;
  z: number;

  constructor(x: number, y?: number, z?: number) {
    this.x = x;
    this.y = y ?? x;
    this.z = z ?? y ?? x;
  }

  /* Object Meta */
  clone(): Vec3 {
    return Vec3.fromArray(JSVec3.clone(this.toArray()));
  }

  toString(): string {
    return `Vec3(${this.x}, ${this.y}, ${this.z})`;
  }

  static Zero(): Vec3 {
    return new Vec3(0);
  }

  static One(): Vec3 {
    return new Vec3(1);
  }

  // Converts a flat array of numbers to Vec3
  static fromArray(arr: any[]): Vec3 {
    return new Vec3(arr[0], arr[1], arr[2]);
  }

  // Returns Vec3 as an array of numbers
  toArray(): number[] {
    return [this.x, this.y, this.z];
  }

  // Converts an array of Vec3 into a flat array of numbers
  static flatArray(arr: Vec3[]): number[] {
    return arr.flatMap(vec => vec.toArray());
  }

  // Converts an array of numbers into an array of Vec3
  static fromList(list: number[] | Float32Array): Vec3[] {
    let arr: Vec3[] = [];
    for (let i = 0; i < list.length; i += 3) {
      arr.push(new Vec3(
        list[i]!,     // TODO: is there any way to do val ?? throw exception inline as in C#?
        list[i + 1]!, // Also, there should be more safety here!
        list[i + 2]!,
      ));
    }
    return arr;
  }

  /* Object Operations & Properties */
  length(): number {
    return JSVec3.length(this.toArray());
  }

  scale(s: number): Vec3 {
    let jsVec = JSVec3.scale(this.toArray(), s) as [number, number, number];
    return new Vec3(jsVec[0], jsVec[1], jsVec[2]);
  }

  /** Component-wise multiplication. */
  hadamard(b: Vec3): Vec3 {
    const x = this.x * b.x;
    const y = this.y * b.y;
    const z = this.z * b.z;
    return new Vec3(x, y, z);
  }

  clamp(min: number, max: number) {
    this.x = Math.max(Math.min(max, this.x), min);
    this.y = Math.max(Math.min(max, this.y), min);
    this.z = Math.max(Math.min(max, this.z), min);
    return this;
  }

  normalize() {
    let jsVec = JSVec3.normalize(this.toArray());
    return new Vec3(jsVec[0]!, jsVec[1], jsVec[2]);
  }

  negate() {
    let jsVec = JSVec3.negate(this.toArray());
    return new Vec3(jsVec[0]!, jsVec[1], jsVec[2]);
  }

  /* Static Operations */
  static add(a: Vec3, b: Vec3): Vec3 {
    return Vec3.fromArray(JSVec3.add(a.toArray(), b.toArray()));
  }

  static sub(a: Vec3, b: Vec3): Vec3 {
    return Vec3.fromArray(JSVec3.sub(a.toArray(), b.toArray()));
  }

  static scale(a: Vec3, s: number): Vec3 {
    return Vec3.fromArray(JSVec3.scale(a.toArray(), s));
  }

  static dot(a: Vec3, b: Vec3): number {
    return JSVec3.dot(a.toArray(), b.toArray());
  }

  static cross(a: Vec3, b: Vec3): Vec3 {
    return Vec3.fromArray(JSVec3.cross(a.toArray(), b.toArray()));
  }

  /** Returns the "average" or center point for a list of Vec3. */
  static average(arr: Vec3[]): Vec3 {
    let c = Vec3.Zero();
    arr.forEach((v: Vec3) => {v = Vec3.add(c, v)});

    c.x = c.x / arr.length;
    c.y = c.y / arr.length;
    c.z = c.z / arr.length;
    return c;
  }

  static lerp(a: Vec3, b: Vec3, t: number): Vec3 {
    let xyz = JSVec3.lerp(a.toArray(), b.toArray(), t);
    return new Vec3(xyz[0], xyz[1], xyz[2]);
  }

  static triangleNormal(p0: Vec3, p1: Vec3, p2: Vec3): Vec3 {
    return Vec3.fromArray(JSVec3.triangleNormal(p0.toArray(), p1.toArray(), p2.toArray()));
  }

  static scalarTriple(a: Vec3, b: Vec3, c: Vec3): number {
    return JSVec3.scalarTriple(a.toArray(), b.toArray(), c.toArray());
  }

  static equal(a: Vec3, b: Vec3): boolean {
    return (
        a.x === b.x &&
        a.y === b.y &&
        a.z === b.z
    );
  }
}

export type Range = [Vec3, Vec3];

// Quick accessor for v.x, v.y, v.z in an iterator without having to convert to array
export interface AxisAccessor {
  name: "x" | "y" | "z";
  get: (v: Vec3) => number;
  set: (v: Vec3, n: number) => void;
}

export const AXES: readonly AxisAccessor[] = [
  { name: "x", get: v => v.x, set: (v, n) => { v.x = n; } },
  { name: "y", get: v => v.y, set: (v, n) => { v.y = n; } },
  { name: "z", get: v => v.z, set: (v, n) => { v.z = n; } },
];

