export { createCloudWebDriverRuntime } from '@agent-device/provider-webdriver/plugin';
export { parseWebDriverAndroidSnapshotNodes } from '@agent-device/provider-webdriver/android-snapshot';
export { deviceIdentity } from '@agent-device/kernel/device-identity';
export { runTreeAlertAction } from '@agent-device/capture-kit/alert-tree-driver';
export { scopeSnapshotNodes } from '@agent-device/capture-kit/snapshot-desktop-projection';
export { createHostAudioProbeCaptureOperations } from '@agent-device/capture-kit';
export { acquireProviderKeyboard } from '@agent-device/contracts/tap-keyboard-occlusion';
export {
  buildScrollGesturePlan, clipScrollViewportAboveKeyboard, scrollKeyboardOccludesSurfaceError,
} from '@agent-device/contracts/scroll-gesture';
export { buildGesturePlan } from '@agent-device/gestures/gesture-plan';
export { acquireProcessLockAcquisition } from '@agent-device/host-kit/file';
export { readCurrentOwnerIdentityAsync as readCurrentOwnerIdentity } from '@agent-device/host-kit/process';
export { attachAndroidScreenReaderFacts as attachReaderFacts } from './packages/platform-android/src/ui-hierarchy-node.ts';
export { buildAndroidScreenReaderOrderEvidence as buildReaderEvidence } from './packages/platform-android/src/snapshot-screen-reader-order.ts';
export {
  resolveManagedProcessIdentity, inspectManagedProcess, terminateManagedProcessSet,
} from './src/platform-runtime-screen-recording-process-host.ts';
