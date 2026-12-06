/** Metro statik görsel importları: `import logo from "./logo.png"` → asset kimliği (number). */
declare module "*.png" {
  const asset: number;
  export default asset;
}
