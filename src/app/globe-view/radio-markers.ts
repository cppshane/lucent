import * as THREE from 'three';
import type { GlobeRadioPoint } from '../radio.models';

/** One draw for the catalogue, plus at most two highlights. Local -Z points outwards. */
export class RadioMarkers extends THREE.Group {
  private readonly normal = new THREE.MeshLambertMaterial({
    color: 0xf8f8fc, emissive: 0xf8f8fc, emissiveIntensity: 0.88,
  });
  private readonly bright = new THREE.MeshLambertMaterial({
    color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.12,
  });
  private readonly hit: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly geometry: THREE.BufferGeometry;
  private readonly highlights: THREE.Mesh[];
  private batch?: THREE.InstancedMesh;
  private stations: GlobeRadioPoint[] = [];
  private readonly indices = new Map<string, number>();
  private readonly highlighted = new Set<number>();
  private readonly targets = new Map<number, THREE.Object3D>();
  private radius = 0;
  private highlightRadius = 0;
  private readonly height: number;

  constructor(
    private readonly unitCylinder: THREE.BufferGeometry,
    private readonly globeRadius: number,
    private readonly hitWidth: number,
    private readonly hitHeight: number,
  ) {
    super();
    this.hit = new THREE.Mesh(
      this.unitCylinder, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
    );
    this.geometry = this.unitCylinder.clone();
    this.highlights = [0, 1].map(() => {
      const mesh = new THREE.Mesh(this.unitCylinder, this.bright);
      mesh.matrixAutoUpdate = false;
      mesh.raycast = () => {};
      mesh.visible = false;
      this.add(mesh);
      return mesh;
    });
    this.height = Math.max(0.0048 * globeRadius, 0.08);
  }

  setStations(stations: GlobeRadioPoint[]): void {
    if (stations === this.stations) return;
    this.stations = stations;
    this.indices.clear();
    this.targets.clear();
    if (this.batch) {
      this.remove(this.batch);
      this.batch.dispose();
    }
    const batch = new THREE.InstancedMesh(this.geometry, this.normal, stations.length);
    this.batch = batch;
    batch.frustumCulled = false;
    // The group handles picking so Three doesn't raycast every instance.
    batch.raycast = () => {};
    const pose = new THREE.Object3D();
    stations.forEach((station, i) => {
      this.indices.set(station.markerId, i);
      pose.position.setFromSphericalCoords(
        this.globeRadius,
        THREE.MathUtils.degToRad(90 - station.latitude),
        THREE.MathUtils.degToRad(station.longitude),
      );
      pose.lookAt(0, 0, 0);
      pose.updateMatrix();
      batch.setMatrixAt(i, pose.matrix);
    });
    this.add(batch);
  }

  updateStyle(baseDegrees: number, hoverDegrees: number, hovered?: string | null, selected?: string): void {
    if (!this.batch) return;
    const scale = THREE.MathUtils.degToRad(0.38) * this.globeRadius;
    const radius = baseDegrees * scale;
    // Zoom changes only the shared cylinder vertices. Station transforms stay on the GPU.
    if (radius !== this.radius) {
      this.radius = radius;
      const src = this.unitCylinder.getAttribute('position');
      const dst = this.geometry.getAttribute('position');
      for (let i = 0; i < src.count; i++) {
        dst.setXYZ(i, src.getX(i) * radius, src.getY(i) * radius, src.getZ(i) * this.height);
      }
      dst.needsUpdate = true;
    }
    this.highlightRadius = hoverDegrees * scale;
    this.highlighted.clear();
    const ids = [hovered, selected === hovered ? undefined : selected];
    this.highlights.forEach((mesh, slot) => {
      const index = this.indices.get(ids[slot] ?? '');
      mesh.visible = index !== undefined;
      if (index === undefined) return;
      this.highlighted.add(index);
      this.batch!.getMatrixAt(index, mesh.matrix);
      mesh.matrix.scale(new THREE.Vector3(this.highlightRadius, this.highlightRadius, this.height));
      mesh.matrixWorldNeedsUpdate = true;
    });
  }

  override raycast(raycaster: THREE.Raycaster, hits: THREE.Intersection[]): void {
    if (!this.batch || !this.radius) return;
    const localRay = raycaster.ray.clone().applyMatrix4(this.matrixWorld.clone().invert());
    const center = new THREE.Vector3();
    const height = this.height * this.hitHeight;
    const maxDistanceSq = (this.highlightRadius * this.hitWidth) ** 2 + (height / 2) ** 2;
    const scale = new THREE.Vector3();
    const matrices = this.batch.instanceMatrix.array;
    for (let i = 0; i < this.stations.length; i++) {
      center.fromArray(matrices, 16 * i + 12).multiplyScalar(1 + height / (2 * this.globeRadius));
      if (localRay.distanceSqToPoint(center) > maxDistanceSq) continue;

      const highlighted = this.highlighted.has(i);
      const width = (highlighted ? this.highlightRadius : this.radius) * this.hitWidth;
      this.batch.getMatrixAt(i, this.hit.matrixWorld);
      this.hit.matrixWorld.scale(scale.set(width, width, height)).premultiply(this.matrixWorld);
      const start = hits.length;
      this.hit.raycast(raycaster, hits);
      if (hits.length === start) continue;
      // globe.gl resolves custom events by object identity and these two metadata fields.
      // Allocate a stable event target only for stations actually hit by a ray.
      let target = this.targets.get(i);
      if (!target) {
        target = Object.assign(new THREE.Object3D(), {
          __globeObjType: 'custom', __data: this.stations[i],
        });
        this.targets.set(i, target);
      }
      for (let j = start; j < hits.length; j++) hits[j].object = target;
    }
  }

  dispose(): void {
    this.batch?.dispose();
    this.geometry.dispose();
    this.hit.material.dispose();
    this.normal.dispose();
    this.bright.dispose();
  }
}
