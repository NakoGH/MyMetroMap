import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import type { UserProfile } from '../types';


// Interface mise à jour : on attend "geoJsongeoJsonData" en plus du profil
interface StaticMapProps {
  userProfile: UserProfile;
  geoJsonData: any; // Les données GeoJSON passées par le parent
}

const StaticMap: React.FC<StaticMapProps> = ({ userProfile, geoJsonData }) => {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current) return;
    
    const width = 800;
    const height = 600;
    
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    // Groupe principal pour tout le contenu (zoomable)
    const g = svg.append("g");

    // Configuration du zoom
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.5, 8]) // Zoom min 0.5x, max 8x
      .on("zoom", (event) => {
        g.attr("transform", event.transform);
      });

    // Applique le zoom au SVG
    svg.call(zoom as any);

    // 1. CONFIGURATION DE LA PROJECTION
    // C'est l'étape clé : on transforme Lat/Lon en X/Y pixels.
    // .fitSize() va automatiquement centrer et zoomer le GeoJSON pour qu'il remplisse le SVG !
    const projection = d3.geoMercator()
      .fitSize([width, height], geoJsonData);

    const pathGenerator = d3.geoPath().projection(projection);

    // 2. SÉPARATION DES DONNÉES
    // Dans ton GeoJSON, tout est mélangé (Points et LineStrings). On les sépare.
    const lines = geoJsonData.features.filter((f: any) => f.geometry.type === "LineString");
    const stations = geoJsonData.features.filter((f: any) => f.geometry.type === "Point");

    // 3. DESSIN DES LIGNES (LAYER 1)
    g.append("g")
      .attr("class", "lines-layer")
      .selectAll("path")
      .data(lines)
      .enter()
      .append("path")
      .attr("d", (d: any) => pathGenerator(d)) // D3 GeoPath fait tout le travail de dessin !
      .attr("fill", "none")
      // Ton JSON contient la couleur dans properties.lines[0].color
      // Attention : la couleur est souvent sans '#', ex: "0077c0". On ajoute le #.
      .attr("stroke", (d: any) => {
          const colorCode = d.properties.lines?.[0]?.color;
          return colorCode ? `#${colorCode}` : "#999";
      })
      .attr("stroke-width", 6)
      .attr("stroke-linecap", "round")
      .attr("stroke-linejoin", "round");

    // 4. DESSIN DES STATIONS (LAYER 2)
    const stationsGroup = g.append("g").attr("class", "stations-layer");
    
    const stationNodes = stationsGroup.selectAll("g")
      .data(stations)
      .enter()
      .append("g")
      .attr("transform", (d: any) => {
          // On projette le point unique de la station
          const [lon, lat] = d.geometry.coordinates;
          const [x, y] = projection([lon, lat]) || [0, 0];
          return `translate(${x}, ${y})`;
      });

    // Le cercle de la station
    stationNodes.append("circle")
      .attr("r", 4)
      .attr("fill", "white")
      .attr("stroke", "#333")
      .attr("stroke-width", 2);

    // Le Label
    stationNodes.append("text")
      .text((d: any) => d.properties.station_label)
      .attr("dy", -10)
      .attr("text-anchor", "middle")
      .attr("font-size", "10px")
      .attr("font-family", "Arial")
      .attr("font-weight", "bold")
      // Halo blanc pour lisibilité
      .style("paint-order", "stroke")
      .style("stroke", "white")
      .style("stroke-width", "3px");

    // 5. GESTION DU PROFIL (ICÔNES)
    // Ici on doit mapper l'ID de la station avec ton userProfile
    // Attention : tes IDs dans le GeoJSON sont complexes (ex: "0x560...").
    // Il faudra peut-être mapper via le nom (station_label) si tu utilises des noms simples dans ton profil.
    /* stationNodes.filter((d: any) => d.properties.station_label === "Bellecour")
       .append("text")
       .text("🏠")
       ...
    */

}, [userProfile, geoJsonData]); // IMPORTANT : On recharge si les données changent

  return (
    <div style={{ width: '100%', height: '100%', background: '#f9f9f9' }}>
        <svg ref={svgRef} width="100%" height="100%" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid meet"/>
    </div>
  );
};

export default StaticMap;