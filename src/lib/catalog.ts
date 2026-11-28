export type Chapter = { id: string; title: string; printedPage: number; pdfPage: number };
export type Material = { id: string; title: string; subtitle: string; kind: string; pages: number; libraryId: string; chapters: Chapter[] };
export const materials: Material[] = [
  { id: 'pep-a1', title: '数学 · 必修第一册', subtitle: '人教A版 · 文件标注2019版', kind: '教材', pages: 270, libraryId: 'libfile_87ada70e56a481919f5b27157121daa2', chapters: [
    {id:'sets',title:'集合与常用逻辑用语',printedPage:1,pdfPage:8},
    {id:'quadratic',title:'一元二次函数、方程和不等式',printedPage:36,pdfPage:43},
    {id:'functions',title:'函数的概念与性质',printedPage:59,pdfPage:66},
    {id:'exp-log',title:'指数函数与对数函数',printedPage:103,pdfPage:110},
    {id:'modelling',title:'数学建模：建立函数模型解决实际问题',printedPage:162,pdfPage:169},
    {id:'trigonometry',title:'三角函数',printedPage:167,pdfPage:174},
  ] },
  { id:'exam-2026', title:'2026高一真题分类汇编', subtitle:'按题型整理 · 作为练习资料', kind:'练习资料',pages:96,libraryId:'libfile_4e01e2af315c81918ffe9ab84ef35375', chapters:[
    {id:'sets',title:'集合与常用逻辑用语',printedPage:3,pdfPage:3},
    {id:'inequalities',title:'不等式的性质',printedPage:12,pdfPage:12},
    {id:'quadratic',title:'三个二次相关题型',printedPage:14,pdfPage:14},
    {id:'am-gm',title:'基本不等式',printedPage:20,pdfPage:20},
    {id:'functions',title:'函数',printedPage:26,pdfPage:26},
    {id:'trigonometry',title:'三角函数',printedPage:76,pdfPage:76},
  ] },
];
export const findMaterial = (id: string) => materials.find(m => m.id === id);
export function chapterAt(material: Material, page: number) {
  return material.chapters.filter(c => c.pdfPage <= page).at(-1);
}
