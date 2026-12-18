import { Link } from 'react-router-dom';

export default function FinalCta({ user }) {
  return (
    <section id="x-cta" className="y-sec">
      <div className="y-wrap">
        <div className="y-ctacard">
          <div className="y-ctacoins" aria-hidden="true">
            <i>₹</i>
            <i>₹</i>
            <i>₹</i>
            <i>₹</i>
            <i>₹</i>
          </div>
          <p className="y-eye" style={{ color: '#7CA2FF' }}>
            Your next plan starts here
          </p>
          <h2 className="y-cth">
            Split the bill.
            <br />
            <em>Keep the friends.</em>
          </h2>
          <p className="y-ctap">
            Make a group, share the link, add the first bill. It takes under a minute.
          </p>
          <div className="y-row y-center">
            <Link to={user ? '/dashboard' : '/signup'} className="x-btn x-btn-p rounded-full">
              <span>{user ? 'Open dashboard' : 'Create your first group'}</span>
              <i>→</i>
            </Link>
            <a href="#x-play" className="x-btn x-btn-g rounded-full">
              <span>Try the playground</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
