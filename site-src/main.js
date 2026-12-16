// Entry for the static page: mounts the real c-roadie-board component, compiled with open-source LWC.
import { createElement } from "lwc";
import RoadieBoard from "c/roadieBoard";

const el = createElement("c-roadie-board", { is: RoadieBoard });
document.querySelector("#app").appendChild(el);
document.body.dataset.ready = "yes";
