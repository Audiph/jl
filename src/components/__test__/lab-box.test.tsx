import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LabBox } from '../lab-box';

const TITLE = 'A title';
const LINE = 'A line.';
const METHOD = 'a method';
const PIECE = 'the piece';

describe('LabBox (index-lab R-03, R-04)', () => {
  it('has its piece on the stage, then a caption of the title, the line and the value, with no heading', () => {
    render(
      <LabBox title={TITLE} line={LINE} method={METHOD}>
        <span>{PIECE}</span>
      </LabBox>,
    );
    const [stage, caption] = Array.from(screen.getByRole('figure').children);
    expect(stage?.textContent).toBe(PIECE);
    expect(caption?.tagName).toBe('FIGCAPTION');
    expect(
      Array.from(
        caption?.querySelectorAll('p') ?? [],
        (part) => part.textContent,
      ),
    ).toEqual([TITLE, LINE, METHOD]);
    expect(screen.queryByRole('heading')).toBeNull();
  });
});
