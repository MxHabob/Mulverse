// babel-plugin-glsl.d.ts
declare module 'babel-plugin-glsl/macro' {
  const glsl: (template: TemplateStringsArray | string, ...substitutions: any[]) => string;

  export default glsl;
}