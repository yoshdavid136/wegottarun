import jwt
from fastapi import Header, HTTPException

from app.config import settings


def get_current_user_id(authorization: str = Header(...)) -> str:
    """
    Verifies the app's own session JWT — the one issued at login by whichever
    service owns auth. This service never issues tokens, only verifies them,
    so login can live anywhere as long as it signs with the shared secret.

    This is deliberately separate from Strava's tokens: the JWT here proves
    "which We Gotta Run! user is making this request," and is what
    expo-secure-store on the client actually holds. Strava's access/refresh
    tokens never reach the client — they're exchanged and stored server-side
    in this same request.
    """
    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise HTTPException(status_code=401, detail="Missing or malformed Authorization header.")

    try:
        payload = jwt.decode(token, settings.jwt_shared_secret, algorithms=[settings.jwt_algorithm])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Session expired, please log in again.")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid session token.")

    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="Session token missing subject claim.")

    return user_id
