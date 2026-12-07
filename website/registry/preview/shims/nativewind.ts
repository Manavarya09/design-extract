// A stand-in for nativewind in the browser previews, where class names
// already work. Never installed; see react-native.tsx beside it.

export const cssInterop = <T,>(component: T, _mapping?: unknown) => component
export const remapProps = cssInterop
export const useColorScheme = () => ({ colorScheme: "light" as const, setColorScheme() {}, toggleColorScheme() {} })
