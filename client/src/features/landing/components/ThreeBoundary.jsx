import { Component } from 'react';

/** If a 3D scene fails (lost GPU, driver bug), drop it quietly and keep the flat version. */
export default class ThreeBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.warn('[splitzy] 3D scene turned off:', error);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
