import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { composeWeather, describeWeatherCode } from "../src/server/providers/weather.js";

describe("weather", () => {
  it("Given WMO code 3, When describing the forecast, Then the condition is Overcast", () => {
    assert.deepEqual(describeWeatherCode(3), { label: "Overcast", icon: "cloud" });
  });

  it("Given a city name and a condition label, When composing weather, Then the city does not overwrite the condition", () => {
    // Given Open-Meteo said Overcast and IP geo said Florence, SC
    // When we merge them for the widget
    // Then label stays the sky and place is the city
    const composed = composeWeather(
      { label: "Overcast", icon: "cloud", temperature: 32.8 },
      { latitude: 34.19, longitude: -79.76, label: "Florence, SC" },
    );
    assert.equal(composed.label, "Overcast");
    assert.equal(composed.place, "Florence, SC");
    assert.equal(composed.latitude, 34.19);
  });
});
