let mediaStream = null;
let promise = null;

export function getMediaStream() {
  if (mediaStream) return Promise.resolve(mediaStream);
  if (promise) return promise;

  promise = navigator.mediaDevices
    .getUserMedia({ video: true, audio: true })
    .then((stream) => {
      mediaStream = stream;
      return stream;
    })
    .catch((error) => {
      console.error("Error getting media stream:", error);
      return null;
    });

  return promise;
}

export function stopMediaStream() {
  if (mediaStream) {
    mediaStream.getTracks().forEach(track => track.stop());
    mediaStream = null;
    promise = null;
  }
}
