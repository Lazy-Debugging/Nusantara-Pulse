'use client';

import { Component, type ReactNode, Suspense, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { MODEL_MANIFEST, type TropicalModelKey } from '@/components/scene/models/modelManifest';

interface ModelErrorState {
  hasError: boolean;
}

class ModelErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  ModelErrorState
> {
  override state: ModelErrorState = { hasError: false };

  static getDerivedStateFromError(): ModelErrorState {
    return { hasError: true };
  }

  override render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function LoadedGlbMesh({
  path,
  scale,
}: {
  path: string;
  scale: number;
}) {
  const gltf = useGLTF(path);
  const cloned = useMemo(() => gltf.scene.clone(true), [gltf.scene]);
  return <primitive object={cloned} scale={scale} />;
}

interface TropicalModelSlotProps {
  modelKey: TropicalModelKey;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scaleMultiplier?: number;
  fallback: ReactNode;
}

/**
 * Menampilkan model .glb dari `public/models/` apabila tersedia di manifes,
 * dan otomatis memakai geometri prosedural sebagai fallback.
 */
export function TropicalModelSlot({
  modelKey,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scaleMultiplier = 1,
  fallback,
}: TropicalModelSlotProps) {
  const spec = MODEL_MANIFEST[modelKey];

  if (!spec.tersedia) {
    return (
      <group position={position} rotation={rotation}>
        {fallback}
      </group>
    );
  }

  return (
    <group position={position} rotation={rotation}>
      <ModelErrorBoundary fallback={fallback}>
        <Suspense fallback={fallback}>
          <LoadedGlbMesh path={spec.path} scale={spec.scale * scaleMultiplier} />
        </Suspense>
      </ModelErrorBoundary>
    </group>
  );
}
