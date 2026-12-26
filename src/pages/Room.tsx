import type { Block } from '../export';
/** Empty lines, an empty frame or a page break of a test. */
export const Room = ({ b }: { b: Extract<Block, { n: number }> }) => b.t === 'page' ? <hr className="pagecut" /> : <div className={b.t === 'box' ? 'answerbox' : 'answerlines'} style={{ height: b.n * 32 }} />;
