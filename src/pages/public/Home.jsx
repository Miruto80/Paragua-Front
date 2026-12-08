import RevealUp from "../../components/animations/RevealUp.jsx";
import Hero from "../../components/public/Hero.jsx";
import Features from "../../components/public/Features.jsx";
import Gallery from "../../components/public/Gallery.jsx";
import Ubication from "../../components/public/Ubication.jsx";
import FeaturedRooms from "../../components/public/FeaturedRooms.jsx";
import AreasOfInterested from "../../components/public/AreasOfInterested.jsx";
import About from "../../components/public/About.jsx";

export default function Home() {
  return (
    <main id="inicio">
      <div className="home-section">
        <Hero />
      </div>
      <RevealUp className="home-section" delay={0.08}>
        <Features />
      </RevealUp>
      <RevealUp className="home-section" delay={0.12}>
        <FeaturedRooms />
      </RevealUp>
      <RevealUp className="home-section" delay={0.08}>
        <About />
      </RevealUp>
      <RevealUp className="home-section" delay={0.08}>
        <Gallery />
      </RevealUp>
      <RevealUp className="home-section" delay={0.08}>
        <AreasOfInterested />
      </RevealUp>
      <RevealUp className="home-section" delay={0.08}>
        <Ubication />
      </RevealUp>
    </main>
  );
}
