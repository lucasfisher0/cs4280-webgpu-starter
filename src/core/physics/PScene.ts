

import {collide, PObject} from "@/core/physics/PObject";
import {Vec3, type AxisAccessor, AXES} from "@/core/math/Vec3";
import {Shape} from "@/core/physics/Shape";
import {Sphere} from "@/core/physics/Sphere";

const TOLERANCE = 1e-9;
const VELOCITY_LOSS = 1 / 120; // Used to hardcode table drag to stop balls

/**
 * This class was written for the Capstone assignment's pool table, and as such is not
 * a good approximator of physics outside of spheres locked to a 2D plane.
 */
export class PScene {
  objects: PObject[] = [];

  scenePhysics(): void {
    const active = this.objects.filter(object => object.active);
    for (let i = 0; i < active.length; i++) {
      this.checkEdges(active[i]!);
      for (let j = i + 1; j < active.length; j++)
        this.testCollision(active[i]!, active[j]!);
      }

    active.forEach((object, i) => {
      const posOld = object.position;
      object.position = Vec3.add(object.position, object.velocity);
      object.velocity = Vec3.add(object.velocity, object.acceleration);

      // Hardcoded: ball rotation and deacceleration
      if (object.shape instanceof Sphere)
      {
        const sp = object.shape as Sphere;
        // const posChange = Vec3.sub(object.position, posOld);
        // const rot = posChange.length() / (2*Math.PI*sp.radius);
        AXES.forEach(axis => {
          const v = axis.get(object.velocity);
          if (Math.abs(v) <= TOLERANCE)
            axis.set(object.velocity, 0);
          else {
            axis.set(object.velocity, v * (1 - VELOCITY_LOSS));
          }
        });

        sp.origin = object.position;
      }
    });
  };

  edges: Vec3[] = [];
  checkEdges(obj: PObject) {
    const objBound = obj.shape.getBounds();
    this.edges.forEach(edge => {
      AXES.forEach(axis => {
        const e = axis.get(edge);
        if (!e || e === Infinity || e === -Infinity) return;

        const oMin = axis.get(objBound.min);
        const oMax = axis.get(objBound.max);
        const v = axis.get(obj.velocity);

        if ((oMin > e && oMin + v <= e) ||
            (oMax < e && oMax + v >= e)) {
          axis.set(obj.velocity, -v);
        }
      });
    });
  };

  testCollision(a: PObject, b: PObject): boolean {
    if (a.shape instanceof Sphere &&
      b.shape instanceof Sphere) {
      const sphereA = a.shape as Sphere;
      const sphereB = b.shape as Sphere;

      const dist = Vec3.sub(b.position, a.position).length();
      if (dist < (sphereA.radius + sphereB.radius)){
        collide(a!, b!);
        return true;
      }
    }
    else
      console.warn("Unimplemented collision type!")

    return false;
  };
}
