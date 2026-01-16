// Fonction de Force Octilinéaire Custom
// Elle va tordre le réseau pour forcer les angles à 45°
export function forceOctilinear(links: any[], strength = 0.5) {
  return (alpha: number) => {
    links.forEach(link => {
      // D3 remplace les ID par les objets noeuds, on récupère les coords
      const source = link.source;
      const target = link.target;
      
      // Sécurité si les coords ne sont pas encore calculées
      if (!source.x || !source.y || !target.x || !target.y) return;

      const dx = target.x - source.x;
      const dy = target.y - source.y;
      
      // 1. Calcul de la distance actuelle et de l'angle actuel
      const distance = Math.sqrt(dx * dx + dy * dy);
      const angle = Math.atan2(dy, dx);

      // 2. Trouver l'angle octilinéaire le plus proche (multiples de PI/4)
      // PI/4 radians = 45 degrés
      const snapAngle = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4);

      // 3. Calculer où le point "target" DEVRAIT être idéalement
      const targetX = source.x + Math.cos(snapAngle) * distance;
      const targetY = source.y + Math.sin(snapAngle) * distance;

      // 4. Appliquer la force (Déplacer source et target l'un vers l'autre)
      // On utilise 'alpha' pour que la force diminue avec le temps (stabilisation)
      const k = strength * alpha;
      
      // On déplace un peu la source...
      source.x += (targetX - target.x) * k * 0.5;
      source.y += (targetY - target.y) * k * 0.5;
      
      // ...et un peu la cible (dans la direction opposée)
      target.x += (target.x - targetX) * k * 0.5;
      target.y += (target.y - targetY) * k * 0.5;
    });
  };
};