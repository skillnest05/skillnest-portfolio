import dynamic from "next/dynamic";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Hero from "@/components/sections/Hero";
import ResumeFAB from "@/components/ResumeFAB";
import MotionProvider from "@/components/MotionProvider";

const About = dynamic(() => import("@/components/sections/About"));
const Skills = dynamic(() => import("@/components/sections/Skills"));
const Projects = dynamic(() => import("@/components/sections/Projects"));
const Services = dynamic(() => import("@/components/sections/Services"));
const Contact = dynamic(() => import("@/components/sections/Contact"));
const AppreciationToast = dynamic(
  () => import("@/components/AppreciationToast")
);

export default function Home() {
  return (
    <MotionProvider>
      {/* Background ambient glow blobs via GPU-free radial gradients */}
      <div
        aria-hidden="true"
        className="fixed -top-[18%] -left-[16%] w-[58vw] h-[58vw] rounded-full pointer-events-none z-0"
        style={{
          background:
            "radial-gradient(circle, rgba(167, 139, 250, 0.18) 0%, rgba(167, 139, 250, 0) 68%)",
        }}
      />
      <div
        aria-hidden="true"
        className="fixed -bottom-[18%] -right-[16%] w-[54vw] h-[54vw] rounded-full pointer-events-none z-0"
        style={{
          background:
            "radial-gradient(circle, rgba(129, 140, 248, 0.18) 0%, rgba(129, 140, 248, 0) 68%)",
        }}
      />

      <Header />

      <main className="w-full pt-20 bg-surface relative z-10">
        <div className="flex flex-col w-full text-on-surface select-none relative overflow-x-hidden">
          {/* Decorative ambient gradients */}
          <div
            aria-hidden="true"
            className="absolute top-[280px] left-[2%] w-[420px] h-[420px] rounded-full pointer-events-none"
            style={{
              background:
                "radial-gradient(circle, rgba(124, 58, 237, 0.1) 0%, rgba(124, 58, 237, 0) 70%)",
            }}
          />
          <div
            aria-hidden="true"
            className="absolute top-[1450px] right-[4%] w-[460px] h-[460px] rounded-full pointer-events-none"
            style={{
              background:
                "radial-gradient(circle, rgba(99, 102, 241, 0.1) 0%, rgba(99, 102, 241, 0) 70%)",
            }}
          />
          <div
            aria-hidden="true"
            className="absolute top-[2650px] left-[6%] w-[520px] h-[520px] rounded-full pointer-events-none"
            style={{
              background:
                "radial-gradient(circle, rgba(124, 58, 237, 0.09) 0%, rgba(124, 58, 237, 0) 70%)",
            }}
          />
          <div
            aria-hidden="true"
            className="absolute top-[3850px] right-[2%] w-[460px] h-[460px] rounded-full pointer-events-none"
            style={{
              background:
                "radial-gradient(circle, rgba(99, 102, 241, 0.1) 0%, rgba(99, 102, 241, 0) 70%)",
            }}
          />

          <Hero />
          <About />
          <Skills />
          <Projects />
          <Services />
          <Contact />
        </div>
      </main>

      <AppreciationToast />
      <ResumeFAB />
      <Footer />
    </MotionProvider>
  );
}
