import { describe, expect, it } from "vitest";
import { kalenderfil } from "@/lib/kalender";

const fil = (over = {}) => kalenderfil({ dag: "2026-12-31", titel: "Sista dagen att lämna tillbaka Omväg", text: "Oanvända, i sin kartong.", fore: 3, id: "a1", ...over }, new Date("2026-12-28T08:05:09.123Z"));

describe("kalenderfilen", () => {
  it("är en heldag som slutar dagen efter, även över nyår", () => {
    expect(fil()).toContain("DTSTART;VALUE=DATE:20261231\r\n");
    expect(fil()).toContain("DTEND;VALUE=DATE:20270101\r\n");
    expect(fil()).toContain("DTSTAMP:20261228T080509Z\r\n");
  });
  it("påminner klockan nio tre dagar före, eller samma dag", () => {
    expect(fil()).toContain("TRIGGER:-P2DT15H");
    expect(fil({ fore: 1 })).toContain("TRIGGER:-P0DT15H");
    expect(fil({ fore: 0 })).toContain("TRIGGER:PT9H");
  });
  it("skriver ett eget namn så att kalendern läser det rätt", () => expect(fil({ titel: "Mina, snygga; \\ skor\nBEGIN:VALARM" })).toContain("SUMMARY:Mina\\, snygga\\; \\\\ skor\\nBEGIN:VALARM"));
  it("bryter långa rader vid 75 byte utan att dela ett å, ä eller ö", () => {
    const ut = fil({ text: "åäö".repeat(60) });
    for (const rad of ut.split("\r\n")) expect(new TextEncoder().encode(rad).length).toBeLessThanOrEqual(75);
    expect(ut.replace(/\r\n /g, "")).toContain("åäö".repeat(60));
  });
});
