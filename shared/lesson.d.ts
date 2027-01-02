export type Run = { t: string; b?: 1; i?: 1; big?: 1; c?: 'blue' | 'green' | 'grey' };
export type Cell = Block[] | { span: number; blocks: Block[] };
export type Block =
  | { k: 'p'; runs: Run[]; h?: 1 | 2; center?: 1; right?: 1; key?: 1 }
  | { k: 'page' } | { k: 'rule'; n: number } | { k: 'img'; id: string } | Art
  | { k: 'table'; kind: 'info' | 'course' | 'inner' | 'marks' | 'sheet'; widths: number[]; rows: Cell[][] };
export type Art = { k: 'art'; id: string; topic: string; lang: string; heads: string[]; scenes: string[] };
export type Lesson = { value: string; aims: string[] };
export const VALUES: string[];
export const MARKS: Record<string, number>;
export function stageEnds(v: number): number[];
export function normalizeLesson(raw: unknown): Lesson;
export function blankLesson(): Lesson;
export function renderLesson(d: Lesson, o: object): string;
export function packPlan(blocks: Block[]): string;
export function cleanPlan(blocks: unknown): Block[];
export function planIn(content: string): Block[] | null;
export function planHtml(blocks: Block[], o?: { photo?: (id: string) => string; edit?: boolean }): string;
export function artOf(blocks: Block[]): Art | null;
export function planText(blocks: Block[]): string;
