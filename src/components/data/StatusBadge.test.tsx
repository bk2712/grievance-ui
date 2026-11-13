import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StatusBadge, STATUS_STYLES } from './StatusBadge';
import type { ApplicationStatus } from '@/types/api';

describe('StatusBadge', () => {
  it('renders a humanised label for each status', () => {
    const { rerender } = render(<StatusBadge status="UNDER_REVIEW" />);
    expect(screen.getByText('Under review')).toBeInTheDocument();

    rerender(<StatusBadge status="IN_PROGRESS" />);
    expect(screen.getByText('In progress')).toBeInTheDocument();

    rerender(<StatusBadge status="RESOLVED" />);
    expect(screen.getByText('Resolved')).toBeInTheDocument();
  });

  it('applies a dedicated color class for each status', () => {
    const statuses: ApplicationStatus[] = [
      'DRAFT',
      'SUBMITTED',
      'UNDER_REVIEW',
      'ASSIGNED',
      'IN_PROGRESS',
      'RESOLVED',
      'REJECTED',
      'REOPENED',
      'ESCALATED',
      'CLOSED',
    ];
    for (const s of statuses) {
      const { container, unmount } = render(<StatusBadge status={s} />);
      const span = container.querySelector('span');
      expect(span).not.toBeNull();
      // The styles map must contain a non-empty entry per status.
      expect(STATUS_STYLES[s]).toBeTruthy();
      // Pick a stable fragment from the mapped class and assert it's on the element.
      const firstClass = STATUS_STYLES[s].split(' ')[0];
      expect(span!.className).toContain(firstClass);
      unmount();
    }
  });
});
