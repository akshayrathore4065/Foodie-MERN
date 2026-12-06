import { Component } from 'react';
import { Link } from 'react-router-dom';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, message: '' });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container empty">
          <div className="emoji-xl">😕</div>
          <h2>Something went wrong</h2>
          <p className="muted">{this.state.message}</p>
          <div className="row gap" style={{ justifyContent: 'center', marginTop: 14 }}>
            <button className="btn ghost" onClick={() => this.setState({ hasError: false, message: '' })}>Try again</button>
            <Link className="btn" to="/" onClick={() => this.setState({ hasError: false, message: '' })}>Go home</Link>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
