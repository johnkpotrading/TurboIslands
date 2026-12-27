/* ==========================================================================
   LES TROIS CARTES DU JEU — nom, image et stades (dans l'ordre de chaque carte).
   Sert au menu : une seule carte est chargée à la fois, en changer recharge le jeu.
   ========================================================================== */
export const CARTES=[
  {n:'Les Îles',vers:'les Îles',ic:'🏝️',d:'Prairies, neige, désert, deux villes et des îles célestes',im:'assets/gfx/carte0.webp',
    st:[['Stade des Cèdres','doubles'],['Dôme Émeraude','standard'],['Palais de Glace','hockey'],['Stade des Cimes','duel'],['Dôme du Lac','chaos'],['Stade du Lagon','geant'],['Dôme Océan','or'],['Stade des Vagues','turbo'],['Colisée Royal','gadgets'],['Stade du Château','lune']]},
  {n:'L\'Espace',vers:'l\'Espace',ic:'🚀',d:'Quatre mondes, quatre cités, des routes de lumière et du vol en voiture',im:'assets/gfx/carte1.webp',
    st:[['Station Orbitale','or'],['Planète aux Anneaux','geant'],['Soucoupe Zorg','gadgets'],['Étoile Polaire','turbo'],['Cratère de la Lune','lune'],['Fusée Titan','standard'],['Comète de Glace','hockey'],['La Parabole','doubles']]},
  {n:'Méga City',vers:'Méga City',ic:'🌆',d:'Une ville géante : gratte-ciel, parcs, fleuve, tunnels et monuments',im:'assets/gfx/carte2.webp',
    st:[['Méga Arena','standard'],['Dôme Néon','chaos'],['Palais d\'Or','or'],['Labo Gadgets','gadgets'],['Stade du Parc','doubles'],['Stade du Fleuve','geant'],['Stade des Docks','turbo'],['Toit du Ciel','duel']]}];
