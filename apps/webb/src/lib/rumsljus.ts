"use client";

import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

/**
 * Ljuset från ett rum runt skon. Det räknas ut på grafikkortet, och telefonen kan ta tillbaka det när man byter app.
 * När vi får det igen lägger three själv upp skon, men ljuset måste räknas om och bilden ritas på nytt. Annars är skon borta.
 */
export function rumsljus(renderare: THREE.WebGLRenderer, scen: THREE.Scene, begar: () => void): () => void {
  const rum = new RoomEnvironment();
  let pmrem = new THREE.PMREMGenerator(renderare);
  let yta = pmrem.fromScene(rum, 0.03);
  scen.environment = yta.texture;
  const tillbaka = () => {
    yta.dispose();
    pmrem.dispose();
    pmrem = new THREE.PMREMGenerator(renderare);
    yta = pmrem.fromScene(rum, 0.03);
    scen.environment = yta.texture;
    begar();
  };
  renderare.domElement.addEventListener("webglcontextrestored", tillbaka);
  return () => {
    renderare.domElement.removeEventListener("webglcontextrestored", tillbaka);
    yta.dispose();
    pmrem.dispose();
    rum.dispose();
  };
}
