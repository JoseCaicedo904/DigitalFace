// @vitest-environment jsdom
import { act } from "react";
import { memoryStorage } from "@/test/storage";
import { hydrateRoot, type Root } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { beforeAll, afterEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import App from "./App";
let root: Root;
beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  Object.defineProperty(window, "localStorage", {
    value: memoryStorage(),
    configurable: true,
  });
  Object.defineProperty(window, "sessionStorage", {
    value: memoryStorage(),
    configurable: true,
  });
  window.matchMedia = vi.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
  }));
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
      unobserve() {}
    },
  );
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      disconnect() {}
      unobserve() {}
    },
  );
  window.scrollTo = vi.fn();
});
afterEach(async () => {
  if (root) await act(async () => root.unmount());
  window.localStorage.clear();
});
describe("Generated HTML hydrates without changing the page contract", () => {
  it.each([
    "/",
    "/es",
    "/brochure",
    "/es/brochure",
    "/pricing",
    "/es/contact",
    "/pay-per-service",
    "/industries/paid-advertising",
    "/es/industries/paid-advertising",
    "/industries/dental-practices",
    "/es/industries/med-spas",
    "/es/industries/aesthetic-medicine",
    "/book",
    "/booking-confirmed",
    "/es/privacy",
    "/es/labs-summit-2026",
  ])("hydrates %s", async (url) => {
    window.history.replaceState({}, "", url);
    const file = "dist/spa/" + (url === "/" ? "index" : url.slice(1)) + ".html";
    const html = fs.readFileSync(file, "utf8");
    const parsed = new DOMParser().parseFromString(html, "text/html");
    document.head.innerHTML = parsed.head.innerHTML;
    document.body.innerHTML = parsed.body.innerHTML;
    const heading = document.querySelector("h1")?.textContent;
    const errors: unknown[] = [];
    await act(async () => {
      root = hydrateRoot(
        document.getElementById("root")!,
        <BrowserRouter>
          <App />
        </BrowserRouter>,
        { onRecoverableError: (error) => errors.push(error) },
      );
      await new Promise((resolve) => setTimeout(resolve, 100));
    });
    expect(errors).toEqual([]);
    expect(document.querySelector("h1")?.textContent).toBe(heading);
    expect(document.querySelectorAll("h1")).toHaveLength(1);
    expect(document.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    if (url.endsWith("/brochure")) {
      // Complete the lazy route import before exercising its document listeners.
      await act(async () => {
        await import("./pages/Brochure");
      });
      expect(errors).toEqual([]);
      const download =
        document.querySelector<HTMLAnchorElement>("nav a[download]");
      const spanish = url.startsWith("/es/");
      const file = "DigitalFace-Brochure-ES.pdf";
      expect(download?.getAttribute("href")).toBe("/downloads/" + file);
      expect(download?.getAttribute("hreflang")).toBe("es");
      expect(download?.download).toBe(file);
      expect(download?.getAttribute("aria-label")).toBe(
        spanish
          ? "Descargar brochure PDF"
          : "Download brochure in Spanish (PDF)",
      );
      expect(fs.existsSync("dist/spa/downloads/DigitalFace-Brochure.pdf")).toBe(
        false,
      );
      expect(download?.closest(".df-slide")).toBeNull();
      expect(
        fs
          .readFileSync("dist/spa/downloads/" + file)
          .equals(fs.readFileSync("public/downloads/" + file)),
      ).toBe(true);
      const activePage = () =>
        document
          .querySelector(".df-slide:not([hidden])")
          ?.getAttribute("data-slide");
      expect(document.querySelectorAll(".df-slide")).toHaveLength(7);
      expect(activePage()).toBe("1");
      expect(
        document.querySelector('link[rel="stylesheet"][href*="/Brochure-"]'),
      ).not.toBeNull();
      const press = async (key: string) =>
        act(async () => {
          document.dispatchEvent(new KeyboardEvent("keydown", { key }));
        });
      await press("ArrowRight");
      expect(activePage()).toBe("2");
      await press("ArrowLeft");
      expect(activePage()).toBe("1");
      await press("End");
      expect(activePage()).toBe("7");
      expect(document.querySelector(".df-book")?.getAttribute("href")).toBe(
        url.startsWith("/es/") ? "/es/book" : "/book",
      );
      await press("Home");
      expect(activePage()).toBe("1");
      window.dispatchEvent(new Event("pointerdown"));
      expect(
        document.querySelector("script[data-df-ghl-chat-widget-loader]"),
      ).toBeNull();
      expect(
        document.querySelector("a.fixed[data-contact-channel=whatsapp]"),
      ).toBeNull();
    }
    if (url === "/" || url === "/es") {
      const href = "/downloads/DigitalFace-Brochure-ES.pdf";
      const link = document.querySelector(`footer a[href="${href}"]`);
      expect(link?.textContent).toBe(
        url === "/es"
          ? "Brochure DigitalFace (PDF)"
          : "DigitalFace brochure (PDF in Spanish)",
      );
      expect(link?.getAttribute("hreflang")).toBe("es");
      expect(link?.getAttribute("type")).toBe("application/pdf");
      expect(document.querySelector('footer a[href$="/brochure"]')).toBeNull();
      expect(document.querySelector(`header a[href="${href}"]`)).toBeNull();
    }
  });
});
