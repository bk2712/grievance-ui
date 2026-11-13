import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AiSuggestionCard } from './AiSuggestionCard';

describe('AiSuggestionCard', () => {
  it('renders nothing when there are no AI suggestions', () => {
    const { container } = render(<AiSuggestionCard />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders summary, department and confidence when provided', () => {
    render(
      <AiSuggestionCard
        suggestedDepartment="Public Works"
        suggestedPriority="HIGH"
        sentiment="NEGATIVE"
        summary="The pothole has been there for weeks."
        confidence={0.87}
      />,
    );
    expect(screen.getByText('AI Suggestions')).toBeInTheDocument();
    expect(screen.getByText('Public Works')).toBeInTheDocument();
    expect(screen.getByText('87% confidence')).toBeInTheDocument();
    expect(screen.getByText(/pothole/i)).toBeInTheDocument();
  });

  it('fires accept and override callbacks', () => {
    const onAccept = vi.fn();
    const onOverride = vi.fn();
    render(
      <AiSuggestionCard
        suggestedPriority="MEDIUM"
        summary="x"
        onAccept={onAccept}
        onOverride={onOverride}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /accept/i }));
    fireEvent.click(screen.getByRole('button', { name: /override/i }));
    expect(onAccept).toHaveBeenCalledTimes(1);
    expect(onOverride).toHaveBeenCalledTimes(1);
  });
});
