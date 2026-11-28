import { ModuleSchema, reperterLesTrous, type FicheParent, type Module } from '@tokam/core';
import module00 from './modules/module-00.json' with { type: 'json' };
import module01 from './modules/module-01.json' with { type: 'json' };
import module02 from './modules/module-02.json' with { type: 'json' };
import module03 from './modules/module-03.json' with { type: 'json' };
import module04 from './modules/module-04.json' with { type: 'json' };
import module04b from './modules/module-04b.json' with { type: 'json' };
import module05 from './modules/module-05.json' with { type: 'json' };
import module06 from './modules/module-06.json' with { type: 'json' };
import module07 from './modules/module-07.json' with { type: 'json' };
import module08 from './modules/module-08.json' with { type: 'json' };
import module09 from './modules/module-09.json' with { type: 'json' };
import module10 from './modules/module-10.json' with { type: 'json' };
import module11 from './modules/module-11.json' with { type: 'json' };

/**
 * Parsing happens at import time on purpose: a module that does not satisfy the
 * domain schema must break the build, not reach a facilitator's device.
 */
export const MODULE_00: Module = ModuleSchema.parse(module00);
export const MODULE_01: Module = ModuleSchema.parse(module01);
export const MODULE_02: Module = ModuleSchema.parse(module02);
export const MODULE_03: Module = ModuleSchema.parse(module03);
export const MODULE_04: Module = ModuleSchema.parse(module04);
/** Second session of module 4 in the guide, carried as 4.5 (identifiers `m04b-`). */
export const MODULE_04B: Module = ModuleSchema.parse(module04b);
export const MODULE_05: Module = ModuleSchema.parse(module05);
export const MODULE_06: Module = ModuleSchema.parse(module06);
export const MODULE_07: Module = ModuleSchema.parse(module07);
export const MODULE_08: Module = ModuleSchema.parse(module08);
export const MODULE_09: Module = ModuleSchema.parse(module09);
export const MODULE_10: Module = ModuleSchema.parse(module10);
/** End-of-programme commitment session ("module de fin"). */
export const MODULE_11: Module = ModuleSchema.parse(module11);

/** Every session of the guide, in curriculum order (0 = introductory session). */
export const MODULES: readonly Module[] = [
  MODULE_00,
  MODULE_01,
  MODULE_02,
  MODULE_03,
  MODULE_04,
  MODULE_04B,
  MODULE_05,
  MODULE_06,
  MODULE_07,
  MODULE_08,
  MODULE_09,
  MODULE_10,
  MODULE_11,
];

export function moduleParNumero(numero: number): Module | undefined {
  return MODULES.find((module) => module.numero === numero);
}

/** Parent questions answered in the guide's words, across all modules. */
export function toutesLesFichesParent(): (FicheParent & { moduleNumero: number })[] {
  return MODULES.flatMap((module) =>
    (module.fichesParent ?? []).map((fiche) => ({ ...fiche, moduleNumero: module.numero })),
  );
}

/**
 * JSON paths still holding `TODO_CONTENU_MINPROFF`. Used by the tests and by the
 * corpus script to state plainly what is missing rather than fill it in.
 */
export function trousDeContenu(module: Module): string[] {
  return reperterLesTrous(module);
}
