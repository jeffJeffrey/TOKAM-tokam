import { ModuleSchema, reperterLesTrous, type Module } from '@tokam/core';
import module08 from './modules/module-08.json' with { type: 'json' };

/**
 * Parsing happens at import time on purpose: a module that does not satisfy the
 * domain schema must break the build, not reach a facilitator's device.
 */
export const MODULE_08: Module = ModuleSchema.parse(module08);

/** Modules currently structured in the repository. */
export const MODULES: readonly Module[] = [MODULE_08];

export function moduleParNumero(numero: number): Module | undefined {
  return MODULES.find((module) => module.numero === numero);
}

/**
 * JSON paths still holding `TODO_CONTENU_MINPROFF`. Used by the tests and by the
 * corpus script to state plainly what is missing rather than fill it in.
 */
export function trousDeContenu(module: Module): string[] {
  return reperterLesTrous(module);
}
