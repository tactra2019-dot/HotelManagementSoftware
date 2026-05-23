type RoomImageTypeKey = 'standard' | 'superior' | 'deluxe' | 'suite' | 'penthouse';

const unsplash = (photoId: string) =>
  `https://images.unsplash.com/photo-${photoId}?auto=format&fit=crop&w=1200&q=80`;

export const DEFAULT_ROOM_IMAGE = unsplash('1611892440504-42a792e24d32');

export const ROOM_TYPE_FALLBACK_IMAGE_BY_KEY: Record<RoomImageTypeKey, string> = {
  standard: unsplash('1743410976738-180b1f15f339'),
  superior: unsplash('1618773928121-c32242e63f39'),
  deluxe: unsplash('1562438668-bcf0ca6578f0'),
  suite: unsplash('1590490360182-c33d57733427'),
  penthouse: unsplash('1590381105924-c72589b9ef3f'),
};

export const ROOM_IMAGE_BY_NUMBER: Record<string, string> = {
  // Floor 1: clean modern hotel rooms.
  '101': unsplash('1743410976738-180b1f15f339'),
  '102': unsplash('1618773928121-c32242e63f39'),
  '103': unsplash('1631049307264-da0ec9d70304'),
  '104': unsplash('1629140727571-9b5c6f6267b4'),
  '105': unsplash('1566665797739-1674de7a421a'),
  '106': unsplash('1582719478250-c89cae4dc85b'),
  '107': unsplash('1540518614846-7eded433c457'),
  '108': unsplash('1611892440504-42a792e24d32'),
  '109': unsplash('1590490360182-c33d57733427'),
  '110': unsplash('1522708323590-d24dbb6b0267'),

  // Floor 2: warmer deluxe bedrooms and junior suites.
  '201': unsplash('1578683010236-d716f9a3f461'),
  '202': unsplash('1551882547-ff40c63fe5fa'),
  '203': unsplash('1505693416388-ac5ce068fe85'),
  '204': unsplash('1562438668-bcf0ca6578f0'),
  '205': unsplash('1568495248636-6432b97bd949'),
  '206': unsplash('1631049552057-403cdb8f0658'),
  '207': unsplash('1711059985570-4c32ed12a12c'),
  '208': unsplash('1549638441-b787d2e11f14'),
  '209': unsplash('1607712617949-8c993d290809'),
  '210': unsplash('1600585154340-be6161a56a0c'),

  // Floor 3: more premium luxury bedrooms.
  '301': unsplash('1731336478850-6bce7235e320'),
  '302': unsplash('1729605411476-defbdab14c54'),
  '303': unsplash('1621293954908-907159247fc8'),
  '304': unsplash('1631049421450-348ccd7f8949'),
  '305': unsplash('1595576508898-0ad5c879a061'),
  '306': unsplash('1668435528344-b70cedd6df88'),
  '307': unsplash('1630660664869-c9d3cc676880'),
  '308': unsplash('1680210851458-b7dc5685e06e'),
  '309': unsplash('1685592437742-3b56edb46b15'),
  '310': unsplash('1737517302831-e7b8a8eaa97c'),

  // Floor 4: upper-floor deluxe rooms and suites.
  '401': unsplash('1725962479542-1be0a6b0d444'),
  '402': unsplash('1651804279611-a0b8b4bdb4f4'),
  '403': unsplash('1747133608846-ac16fb165862'),
  '404': unsplash('1760573776062-7d2a7baeb49d'),
  '405': unsplash('1596394516093-501ba68a0ba6'),
  '406': unsplash('1667125095636-dce94dcbdd96'),
  '407': unsplash('1576354302919-96748cb8299e'),
  '408': unsplash('1729605412224-147d072d3667'),
  '409': unsplash('1756504473784-f36ce0e6778c'),
  '410': unsplash('1592229505801-77b31918d822'),

  // Floor 5: highest-floor deluxe rooms, suites, and penthouses.
  '501': unsplash('1592229506151-845940174bb0'),
  '502': unsplash('1592229505726-ca121723b8ef'),
  '503': unsplash('1661258320748-6c3ec4641813'),
  '504': unsplash('1675409145919-277c0fc2aa7d'),
  '505': unsplash('1777180249046-abf7d640e0d9'),
  '506': unsplash('1767050387941-b97f0d5a3232'),
  '507': unsplash('1761470371217-a4de0ff0e8df'),
  '508': unsplash('1765862835193-3c37388a409e'),
  '509': unsplash('1587985064135-0366536eab42'),
  '510': unsplash('1776761363365-ad83248b93df'),
};

const ROOM_IMAGES_BY_TYPE: Record<RoomImageTypeKey, string[]> = {
  standard: [
    ROOM_IMAGE_BY_NUMBER['101'],
    ROOM_IMAGE_BY_NUMBER['102'],
    ROOM_IMAGE_BY_NUMBER['103'],
    ROOM_IMAGE_BY_NUMBER['104'],
  ],
  superior: [
    ROOM_IMAGE_BY_NUMBER['105'],
    ROOM_IMAGE_BY_NUMBER['106'],
    ROOM_IMAGE_BY_NUMBER['107'],
    ROOM_IMAGE_BY_NUMBER['108'],
  ],
  deluxe: [
    ROOM_IMAGE_BY_NUMBER['201'],
    ROOM_IMAGE_BY_NUMBER['202'],
    ROOM_IMAGE_BY_NUMBER['203'],
    ROOM_IMAGE_BY_NUMBER['204'],
    ROOM_IMAGE_BY_NUMBER['301'],
    ROOM_IMAGE_BY_NUMBER['302'],
    ROOM_IMAGE_BY_NUMBER['401'],
    ROOM_IMAGE_BY_NUMBER['402'],
    ROOM_IMAGE_BY_NUMBER['501'],
    ROOM_IMAGE_BY_NUMBER['502'],
  ],
  suite: [
    ROOM_IMAGE_BY_NUMBER['109'],
    ROOM_IMAGE_BY_NUMBER['110'],
    ROOM_IMAGE_BY_NUMBER['209'],
    ROOM_IMAGE_BY_NUMBER['210'],
    ROOM_IMAGE_BY_NUMBER['309'],
    ROOM_IMAGE_BY_NUMBER['310'],
    ROOM_IMAGE_BY_NUMBER['409'],
    ROOM_IMAGE_BY_NUMBER['410'],
    ROOM_IMAGE_BY_NUMBER['505'],
    ROOM_IMAGE_BY_NUMBER['506'],
  ],
  penthouse: [
    ROOM_IMAGE_BY_NUMBER['507'],
    ROOM_IMAGE_BY_NUMBER['508'],
    ROOM_IMAGE_BY_NUMBER['509'],
    ROOM_IMAGE_BY_NUMBER['510'],
  ],
};

const normalizeRoomTypeKey = (roomTypeKey?: string | null): RoomImageTypeKey => {
  const key = (roomTypeKey || '').trim().toLowerCase();

  if (key === 'standard') return 'standard';
  if (key === 'superior') return 'superior';
  if (key === 'suite') return 'suite';
  if (key === 'penthouse') return 'penthouse';
  return 'deluxe';
};

export const getRoomTypeFallbackImage = (roomTypeKey?: string | null) => {
  return ROOM_TYPE_FALLBACK_IMAGE_BY_KEY[normalizeRoomTypeKey(roomTypeKey)];
};

export const getRoomImageForSeed = (roomNumber: string, roomTypeKey?: string | null) => {
  const exactImage = ROOM_IMAGE_BY_NUMBER[roomNumber];
  if (exactImage) return exactImage;

  const typeKey = normalizeRoomTypeKey(roomTypeKey);
  const images = ROOM_IMAGES_BY_TYPE[typeKey];
  const index = Number.parseInt(roomNumber, 10);

  if (!Number.isNaN(index) && images.length > 0) {
    return images[index % images.length];
  }

  return getRoomTypeFallbackImage(typeKey) || DEFAULT_ROOM_IMAGE;
};
