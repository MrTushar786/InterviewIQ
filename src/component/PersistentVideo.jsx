import { useEffect, useRef } from "react";
import { getMediaStream } from "../utils/mediaStream"; 
import "../css/persistentVideo.css"
function PersistentVideo() {
    const localVideoRef = useRef(null);

    useEffect(() => {
        let active = true;

        getMediaStream().then((stream) => {
            if (active && localVideoRef.current) {
                localVideoRef.current.srcObject = stream;
            }
        });

        return () => {
            active = false;
        };
    }, []);

    return (
        <div className="persistent-video-container">
            <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
                className="persistent-video"
            />
            <div className="persistent-video-label">You</div>
        </div>


    );
}

export default PersistentVideo;
