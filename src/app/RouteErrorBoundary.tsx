import { Component, type ReactNode } from "react";
import { BootLoading } from "../shared/ui/BootLoading";

type Props = { children: ReactNode };
type State = { failed: boolean };

export class RouteErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error("[splitroom] Không thể tải trang", error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <BootLoading
        title="Không thể tải trang"
        subtitle="Kiểm tra kết nối mạng rồi thử lại. Các trang đã mở trước đó vẫn dùng được."
      >
        <button type="button" className="btn btn--primary btn--sm" onClick={() => window.location.reload()}>
          Thử lại
        </button>
      </BootLoading>
    );
  }
}
