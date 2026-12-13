export const pages = {
  home: {
    image: "/assets/atlas/reef.webp",
    path: "/",
    title: "Ankit Upadhyay · Computer vision for biodiversity",
    description:
      "Ankit Upadhyay is a computer science PhD researcher at Rensselaer Polytechnic Institute. Explore his wildlife research, publications, and field notes.",
    load: () => import("./components/HomePage"),
  },
  news: {
    image: "/assets/atlas/seagrass-shelf.webp",
    path: "/news/",
    title: "Latest news · Ankit Upadhyay",
    description: "Recent publications, conference presentations, and awards from Ankit Upadhyay.",
    load: () => import("./components/NewsSection"),
  },
  publications: {
    image: "/assets/atlas/acacia.webp",
    path: "/publications/",
    title: "Publications · Ankit Upadhyay",
    description:
      "Papers and manuscripts on individual animal identification, wildlife behavior, multilingual AI, and evidence grounding.",
    load: () => import("./components/PublicationsSection"),
  },
  contact: {
    image: "/assets/atlas/river.webp",
    path: "/contact/",
    title: "Contact me · Ankit Upadhyay",
    description:
      "Get in touch with Ankit Upadhyay about wildlife computer vision, foundation models, research collaborations, and internships.",
    load: () => import("./components/ContactPage"),
  },
};

export function currentPage(pathname) {
  const path = pathname.replace(/index\.html$/, "").replace(/\/$/, "") + "/";
  return Object.keys(pages).find((key) => pages[key].path === path) ?? "home";
}
