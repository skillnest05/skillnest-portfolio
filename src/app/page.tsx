import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Hero from "@/components/sections/Hero";
import About from "@/components/sections/About";
import Skills from "@/components/sections/Skills";
import Projects from "@/components/sections/Projects";
import Services from "@/components/sections/Services";
import Contact from "@/components/sections/Contact";
import ResumeFAB from "@/components/ResumeFAB";

export default function Home() {
  return (
    <>
      {/* Background ambient glow blobs */}
      <div className="fixed top-[-10%] left-[-10%] w-[45vw] h-[45vw] rounded-full bg-tertiary-container/20 blur-[130px] pointer-events-none z-0" />
      <div className="fixed bottom-[-10%] right-[-10%] w-[40vw] h-[40vw] rounded-full bg-primary-container/20 blur-[140px] pointer-events-none z-0" />

      <Header />

      <main className="w-full pt-20 bg-surface relative z-10">
        <div className="flex flex-col w-full text-on-surface select-none relative overflow-x-hidden">
          {/* Decorative ambient blobs */}
          <div className="absolute top-[8%] left-[5%] w-72 h-72 rounded-full bg-tertiary/10 blur-[90px] pointer-events-none" />
          <div className="absolute top-[28%] right-[8%] w-80 h-80 rounded-full bg-primary/10 blur-[100px] pointer-events-none" />
          <div className="absolute top-[52%] left-[10%] w-96 h-96 rounded-full bg-tertiary/10 blur-[110px] pointer-events-none" />
          <div className="absolute top-[75%] right-[5%] w-80 h-80 rounded-full bg-primary/10 blur-[95px] pointer-events-none" />

          <Hero />
          <About />
          <Skills />
          <Projects />
          <Services />
          <Contact />
        </div>
      </main>

      <ResumeFAB />
      <Footer />
    </>
  );
}
