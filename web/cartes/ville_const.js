/* mesures communes de la Méga City (mètres) */
export const NIV=-14,TROT=.14,PAS=120,HA=8,HS=5.6,BORD=1200,RIVE=55,QUAI=76,NL=21;
export const L0=i=>-BORD+PAS*i;
export const demi=i=>i===1||i===19?12:i%2===0?HA:HS;   // demi-largeur d'une rue ; une ligne sur deux est une avenue ; 1 et 19 : boulevard sous le périphérique
