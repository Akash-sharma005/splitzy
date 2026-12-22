import * as THREE from 'three';

export const FIGURE_SIZE = 1.12;

/** A small figure for one member. */
export function person(color) {
  const g = new THREE.Group();
  const cloth = new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
  const skin = new THREE.MeshStandardMaterial({ color: '#f2c39b', roughness: 0.7 });
  const hair = new THREE.MeshStandardMaterial({ color: '#3a2a2a', roughness: 0.9 });
  const add = (geo, mat, y) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.y = y;
    m.castShadow = true;
    g.add(m);
    return m;
  };
  add(new THREE.CapsuleGeometry(0.13, 0.2, 6, 16), cloth, 0.23);
  add(new THREE.SphereGeometry(0.135, 20, 16), skin, 0.56);
  add(new THREE.SphereGeometry(0.143, 20, 12, 0, Math.PI * 2, 0, 1.35), hair, 0.575).rotation.x =
    -0.35;
  g.scale.setScalar(FIGURE_SIZE);
  return g;
}
