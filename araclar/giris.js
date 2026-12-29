// lib/paket.js dosyasının kaynağı: sayfanın kullandığı three ve manifold parçaları.
import createManifold from 'manifold-3d';
import wasm from 'manifold-3d/manifold.wasm';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  WebGLRenderer, Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, Group, Mesh, BufferGeometry,
  BufferAttribute, PlaneGeometry, CircleGeometry, MeshStandardMaterial, MeshBasicMaterial, ShadowMaterial,
  CanvasTexture, SRGBColorSpace, PCFSoftShadowMap, Vector3, Color,
} from 'three';
export const geometri = async () => {
  const m = await createManifold({ wasmBinary: wasm });
  m.setup?.();
  return m;
};
export const uc = {
  WebGLRenderer, Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, Group, Mesh, BufferGeometry,
  BufferAttribute, PlaneGeometry, CircleGeometry, MeshStandardMaterial, MeshBasicMaterial, ShadowMaterial,
  CanvasTexture, SRGBColorSpace, PCFSoftShadowMap, Vector3, Color, OrbitControls, toCreasedNormals,
};
