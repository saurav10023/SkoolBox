import Bag from "./Bag";
import Hero from "./Hero";
import Socks from "./Socks";
import Stationery from "./Stationery";
import Uniform from "./Uniform";

function Home() {
  return (
    <div>
      <Hero />
      <Uniform/>
      <Stationery/>
      <Socks/>
      <Bag/>
    </div>
  );
}

export default Home;