import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TopNav } from './TopNav';

describe('TopNav', () => {
  it('renders no visible navigation buttons', () => {
    const { container } = render(<TopNav currentPage="groups" onPageChange={() => {}} hasGroup={true} isTabEnabled={() => true} />);

    expect(container).toBeEmptyDOMElement();
  });
});
