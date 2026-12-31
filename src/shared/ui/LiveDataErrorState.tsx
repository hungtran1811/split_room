import { Button } from "./Button";
import { EmptyState } from "./EmptyState";

type LiveDataErrorStateProps = {
  title: string;
  message: string;
  onRetry: () => void;
};

export function LiveDataErrorState({ title, message, onRetry }: LiveDataErrorStateProps) {
  return (
    <div role="alert">
      <EmptyState
        title={title}
        description={message}
        action={<Button variant="ghost" onClick={onRetry}>Thử lại</Button>}
      />
    </div>
  );
}
