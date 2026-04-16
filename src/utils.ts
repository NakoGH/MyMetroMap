/**
 * Vérifie si un lien (LineString) fait partie du chemin calculé
 * Compare les coordonnées des extrémités du lien avec les stations du chemin
 */
export function isLinkInPath(
  lineFeature: any,
  pathStations: string[],
  stations: any[],
  stationNameToId: Record<string, string>
): boolean {
  if (pathStations.length < 2) return true;
  
  const coords = lineFeature.geometry.coordinates;
  if (!coords || coords.length < 2) return false;
  
  const startCoords = coords[0];
  const endCoords = coords[coords.length - 1];
  
  // Fonction helper pour trouver une station par coordonnées
  const findStationByCoords = (lon: number, lat: number): any => {
    const tolerance = 0.0001;
    return stations.find((s: any) => {
      const [sLon, sLat] = s.geometry.coordinates;
      return Math.abs(sLon - lon) < tolerance && Math.abs(sLat - lat) < tolerance;
    });
  };
  
  const startStation = findStationByCoords(startCoords[0], startCoords[1]);
  const endStation = findStationByCoords(endCoords[0], endCoords[1]);
  
  if (!startStation || !endStation) return false;
  
  const startStationId = stationNameToId[startStation.properties.station_label];
  const endStationId = stationNameToId[endStation.properties.station_label];
  
  if (!startStationId || !endStationId) return false;
  
  const index1 = pathStations.indexOf(startStationId);
  const index2 = pathStations.indexOf(endStationId);
  
  return index1 !== -1 && index2 !== -1 && Math.abs(index1 - index2) === 1;
}

  export function downloadDataUrl(dataUrl: string, filename: string): void {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    link.click();
  }

  export function exportSvgElement(svgElement: SVGSVGElement, filename: string): void {
    const clonedSvg = svgElement.cloneNode(true) as SVGSVGElement;

    if (!clonedSvg.getAttribute('xmlns')) {
      clonedSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    }
    if (!clonedSvg.getAttribute('xmlns:xlink')) {
      clonedSvg.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
    }

    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(clonedSvg);
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const objectUrl = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    link.click();

    URL.revokeObjectURL(objectUrl);
  }
