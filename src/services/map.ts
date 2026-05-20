import axios from './axios';

export const getRoute = async (coordinates: string, overview: string = 'full', geometries: string = 'geojson') => {
    return await axios({
        method: 'GET',
        url: `/map/route`,
        params: { coordinates, overview, geometries }
    });
};
