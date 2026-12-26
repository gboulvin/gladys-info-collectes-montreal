# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.2] - 2026-12-26

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

### Fixed

- Memory growth: date formatters are now built once and reused instead of at every call.

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-04

### Added

- First version of the Info-collectes Montréal integration, created from the Gladys JavaScript template.
- Collection schedule of a Montréal address (postal code and civic number) read from the public Info-collectes service: one "days until collection" sensor for household waste, recycling, food waste and bulky items.
- Scene triggers `collection_today` and `collection_tomorrow`, scene action `refresh_collections`, dashboard widget `next_collections`, and a "Test the address" button.
- Manifest texts and documentation in English, French, German and Spanish; new cover image.

### Removed

- The template's demo devices (weather station, light, plug, switch, motion sensor, camera) and the Open-Meteo example.

### Changed

- The Gladys integration SDK was already at its latest version (0.16.1): no upgrade needed.

[Unreleased]: https://github.com/gboulvin/gladys-info-collectes-montreal/compare/v1.1.2...HEAD
[1.1.2]: https://github.com/gboulvin/gladys-info-collectes-montreal/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/gboulvin/gladys-info-collectes-montreal/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-info-collectes-montreal/releases/tag/v1.1.0
