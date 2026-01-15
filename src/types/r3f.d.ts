import type { DofPointsMaterial } from './dof-points-material'
import type { SimulationMaterial } from './simulation-material'

declare module '@react-three/fiber' {
  interface ThreeElements {
    dofPointsMaterial: ReactThreeFiber.Node<DofPointsMaterial, typeof DofPointsMaterial>
    simulationMaterial: ReactThreeFiber.Node<SimulationMaterial, typeof SimulationMaterial>
  }
}