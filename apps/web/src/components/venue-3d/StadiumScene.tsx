"use client";

import { useMemo } from "react";
import { getStadiumArchitectureMetrics, type ConcertStadiumConfig } from "@venu/venue-engine-core";
import StadiumStructure from "./StadiumStructure";
import SeatingTier from "./SeatingTier";
import StageGeometry from "./StageGeometry";
import StadiumRoof from "./StadiumRoof";
import ConcertLighting from "./ConcertLighting";

interface StadiumSceneProps {
  config?: Partial<ConcertStadiumConfig>;
}

/**
 * Full 360-degree circular concert stadium architecture (and optional open-air pitch mode):
 * structural concrete tiers, physical aisles, entrances, central stage/catwalk, roof trusses & lighting.
 */
export default function StadiumScene({ config }: StadiumSceneProps) {
  const metrics = useMemo(() => getStadiumArchitectureMetrics(config), [config]);

  return (
    <group>
      <ConcertLighting metrics={metrics} />
      <StadiumStructure metrics={metrics} />

      {metrics.decks.map((deck, idx) => (
        <SeatingTier
          key={deck.code}
          deck={deck}
          deckIndex={idx}
          sectors={metrics.sectorAngles}
          aisleWidth={metrics.aisleWidth}
          mode={metrics.mode}
        />
      ))}

      <StageGeometry
        mode={metrics.mode}
        stageRadius={metrics.stageRadius}
        catwalkLength={metrics.catwalkLength}
      />

      <StadiumRoof metrics={metrics} />
      <fog
        attach="fog"
        args={[metrics.openAir ? "#0d1322" : "#090b12", 42, 118]}
      />
    </group>
  );
}
