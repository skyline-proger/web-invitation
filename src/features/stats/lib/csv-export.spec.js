/**
 * Unit tests for host CSV export (UTF-8 BOM, RFC-4180 quoting, formula-injection escaping)
 * and guest search/filter helpers.
 */

import { describe, it, expect } from "vitest";
import { buildGuestsCsv, escapeCsvCell } from "./csv-export.js";
import {
  GUEST_FILTERS,
  countGuestFilters,
  filterGuests,
} from "./filter-guests.js";

describe("host stats csv-export & filtering", () => {
  it("neutralizes Excel formula injection and quotes RFC-4180 special characters", () => {
    expect(escapeCsvCell("=SUM(A1:A5)")).toBe("'=SUM(A1:A5)");
    expect(escapeCsvCell("+77011234567")).toBe("'+77011234567");
    expect(escapeCsvCell("-cmd")).toBe("'-cmd");
    expect(escapeCsvCell("@evil")).toBe("'@evil");
    expect(escapeCsvCell('Hello, "World"\nLine 2')).toBe(
      '"Hello, ""World""\nLine 2"',
    );
  });

  it("builds a UTF-8 BOM CSV with localized Kazakh (default) and Russian headers/statuses", () => {
    const sampleGuests = [
      {
        id: 1,
        guest_name: "Ерлан, Сәуле",
        attendance_status: "ATTENDING",
        adults_count: 2,
        children_count: 1,
        is_public: false,
        message: 'Бақытты "болыңыздар"!',
        created_at: "2026-06-20T12:30:00.000Z",
      },
      {
        id: 2,
        guest_name: "Айдар",
        attendance_status: "NOT_ATTENDING",
        adults_count: 2,
        children_count: 1,
        is_public: true,
        message: "Келе алмаймын",
        created_at: "2026-06-20T13:00:00.000Z",
      },
    ];

    // Default Kazakh export
    const kzCsv = buildGuestsCsv(sampleGuests, "kz");
    expect(kzCsv.startsWith("\uFEFF")).toBe(true);
    const kzLines = kzCsv.slice(1).trim().split("\r\n");
    expect(kzLines).toHaveLength(3);
    expect(kzLines[0]).toBe(
      "Қонақтың аты,Мәртебесі,Ересектер,Балалар,Барлық қонақтар,Көрінуі,Тілек,Жауап күні",
    );
    expect(kzLines[1]).toContain('"Ерлан, Сәуле",Келеді,2,1,3,Жасырын');
    expect(kzLines[1]).toContain('"Бақытты ""болыңыздар""!"');
    expect(kzLines[2]).toContain(
      "Айдар,Келе алмайды,0,0,0,Ашық,Келе алмаймын",
    );

    // Russian export
    const ruCsv = buildGuestsCsv(sampleGuests, "ru");
    expect(ruCsv.startsWith("\uFEFF")).toBe(true);
    const ruLines = ruCsv.slice(1).trim().split("\r\n");
    expect(ruLines).toHaveLength(3);
    expect(ruLines[0]).toBe(
      "Имя гостя,Статус,Взрослые,Дети,Всего гостей,Видимость,Пожелание,Дата ответа",
    );
    expect(ruLines[1]).toContain('"Ерлан, Сәуле",Придет,2,1,3,Скрыто');
    expect(ruLines[2]).toContain("Айдар,Не придет,0,0,0,Публично,Келе алмаймын");
  });

  it("filters guests by search query, status, and private visibility", () => {
    const guests = [
      {
        id: 1,
        guest_name: "Айдар",
        attendance_status: "ATTENDING",
        is_public: true,
        message: "Құтты болсын!",
      },
      {
        id: 2,
        guest_name: "Сәуле",
        attendance_status: "ATTENDING",
        is_public: false,
        message: "Жеке тілек",
      },
      {
        id: 3,
        guest_name: "Марат",
        attendance_status: "NOT_ATTENDING",
        is_public: true,
        message: "Кешіріңіз",
      },
    ];

    expect(countGuestFilters(guests)).toEqual({
      ALL: 3,
      ATTENDING: 2,
      NOT_ATTENDING: 1,
      MAYBE: 0,
      PRIVATE: 1,
    });

    expect(
      filterGuests(guests, { filter: GUEST_FILTERS.PRIVATE }).map((g) => g.id),
    ).toEqual([2]);

    expect(
      filterGuests(guests, { filter: GUEST_FILTERS.ALL, query: "жеке" }).map(
        (g) => g.id,
      ),
    ).toEqual([2]);

    expect(
      filterGuests(guests, {
        filter: GUEST_FILTERS.NOT_ATTENDING,
        query: "марат",
      }).map((g) => g.id),
    ).toEqual([3]);
  });
});
