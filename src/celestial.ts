export function populateSky() {
  const animations: Animation[] = [];
  for (const host of document.querySelectorAll(".deep-space, .space")) {
    const layer =
      host.querySelector<HTMLElement>(".celestial") ??
      document.createElement("div");
    layer.className = "celestial";
    layer.setAttribute("aria-hidden", "true");
    host.append(layer);
    // Pre-rendered textures from scripts/planet.ts and galaxy.ts.
    for (const name of ["saturn", "whirlpool"]) {
      const planet = name === "saturn";
      const body = new Image(planet ? 580 : 500, planet ? 300 : 250);
      body.alt = "";
      body.className = name;
      body.decoding = "async";
      body.src = import.meta.env.BASE_URL + name + ".webp";
      layer.append(body);
      animations.push(
        body.animate(
          [
            { transform: "translate(0,0)" },
            {
              transform: planet ? "translate(12%,-9%)" : "translate(-9%,12%)",
            },
          ],
          {
            duration: planet ? 18500 : 28000,
            direction: "alternate",
            easing: "ease-in-out",
            iterations: Infinity,
          },
        ),
      );
    }
    // Short passes with long, unequal gaps keep the sky quiet between meteors.
    for (const [index, duration] of [11900, 17300, 23100].entries()) {
      const meteor = document.createElement("i");
      meteor.className = "meteor";
      layer.append(meteor);
      const flight = 1050 / duration;
      animations.push(
        meteor.animate(
          [
            { opacity: 0, transform: "translateX(0) scaleX(.25)" },
            {
              opacity: 0.9,
              offset: flight * 0.3,
              transform: "translateX(-80%) scaleX(.82)",
            },
            {
              opacity: 0,
              offset: flight,
              transform: "translateX(-310%) scaleX(1)",
            },
            { opacity: 0, transform: "translateX(-310%) scaleX(1)" },
          ],
          { duration, delay: 1300 + index * 4600, iterations: Infinity },
        ),
      );
    }
  }
  return animations;
}
