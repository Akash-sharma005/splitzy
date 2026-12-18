import { useAuth } from '../../auth/AuthContext.jsx';
import LandingNav from '../components/LandingNav.jsx';
import Hero from '../components/Hero.jsx';
import BillStory from '../components/BillStory.jsx';
import Wordmark from '../components/Wordmark.jsx';
import Manifesto from '../components/Manifesto.jsx';
import HowItWorks from '../components/HowItWorks.jsx';
import SettleUp from '../components/SettleUp.jsx';
import SplitCalculator from '../components/SplitCalculator.jsx';
import Playground from '../components/Playground.jsx';
import UseCases from '../components/UseCases.jsx';
import RentCalculator from '../components/RentCalculator.jsx';
import Features from '../components/Features.jsx';
import ActivityMarquee from '../components/ActivityMarquee.jsx';
import FeatureLab from '../components/FeatureLab.jsx';
import ChatVsSplitzy from '../components/ChatVsSplitzy.jsx';
import Stories from '../components/Stories.jsx';
import Journal from '../components/Journal.jsx';
import Faq from '../components/Faq.jsx';
import FinalCta from '../components/FinalCta.jsx';
import LandingFooter from '../components/LandingFooter.jsx';
import ToastProvider from '../components/Toast.jsx';
import MotionLayer from '../components/MotionLayer.jsx';
import Preloader from '../components/Preloader.jsx';
import '../landing.css';

/**
 * Homepage, built from Splitzy-Homepage-Final.html.
 * Built in steps: sections, interactivity, motion, 3D, polish.
 * Logged-in visitors see "Open dashboard" instead of the sign-up buttons.
 */
export default function LandingPage() {
  const { user } = useAuth();
  return (
    <ToastProvider>
      <div className="landing-root">
        <title>Splitzy: split bills, not friendships</title>
        <a href="#fx-hero" className="fx-skip">
          Skip to content
        </a>
        <Preloader />
        <MotionLayer />
        <LandingNav user={user} />
        <main id="top">
          <Hero user={user} />
          <BillStory />
          <Wordmark />
          <Manifesto />
          <HowItWorks />
          <SettleUp />
          <SplitCalculator />
          <Playground />
          <UseCases />
          <RentCalculator />
          <Features />
          <ActivityMarquee />
          <FeatureLab />
          <ChatVsSplitzy />
          <Stories />
          <Journal />
          <Faq />
          <FinalCta user={user} />
        </main>
        <LandingFooter />
      </div>
    </ToastProvider>
  );
}
