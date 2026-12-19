// 실사 하늘 묶음(sky_fx.js)이 부르는 EXR 읽기 자리 — 하늘빛 자료를 그 자리에서 계산하므로 파일은 읽지 않는다(12/19)
export class EXRLoader { constructor() { this.type = 1016; } setDataType(t) { this.type = t; return this; } load() { throw new Error('EXR files are not used'); } }
