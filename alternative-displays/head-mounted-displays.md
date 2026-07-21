# Head Mounted Displays

You could also describe this section as "Near Eye" displays depending on the type. As things get smaller, describing them as Head Mounted will start to sound a bit odd.

## Head mounted displays <a href="#e3cc" id="e3cc"></a>

![Hugo Gernsback’s Television Goggles — 1963](https://miro.medium.com/max/1400/1\*ktiFVd3sZ9XWNz53ecC4fg.jpeg)

[Head-mounted displays](https://en.wikipedia.org/wiki/Head-mounted\_display) (HMDs) could have their own article by themselves, but they are worth briefly mentioning here. These displays have been around in some form since at least the [1960s](http://www.medien.ifi.lmu.de/lehre/ss09/ar/p757-sutherland.pdf). These can be divided into two types depending on whether they are used for virtual reality, augmented, or mixed reality.

HMDs for virtual reality are typically a standard display (primarily OLED these days) and optics that are strapped to a user’s face. Current consumer examples would be the various Oculus Rift Headsets (ie Oculus Quest 2), HTC Reverb, Playstation VR, and Valve Index.&#x20;

In these displays, software renders a separate image for each eye, and sensors in the headset (or external tracking cameras) allow the software to adjust the rendered camera position to give an illusion of moving your head in a virtual space. The brain is extremely sensitive to latency between your head movements and what it expects your eyes to see. If the latency or delay between those two is too high, the sense of immersion is lost and some users can experience motion sickness. To counteract this, the tracking devices and displays are engineered to keep this latency as low as possible. To counteract the latency issue, the refresh rate of the display is usually higher than most 60hz monitors, which means that your content must be able to run faster than 60fps as well.&#x20;

![Toshiba’s 2006 Full Dome HMD — Source](https://miro.medium.com/max/936/1\*ncnBKNTaOjNtyImx5B6tMw.jpeg)

HMDs for augmented and mixed reality have a lot of different display methods depending on the manufacturer and the end goal. Eventually, the difference between augmented reality and virtual reality displays may only be a switch or fader that dims out the “real world” as the generated graphics are given more emphasis. The old Google Glass used a prism/projector [technique](http://gizmodo.com/5994132/heres-how-google-glass-actually-works). Microsoft Hololens and Hololens 2 uses an unusual method of [edge lit holography](https://www.google.com/url?sa=t\&rct=j\&q=\&esrc=s\&source=web\&cd=1\&cad=rja\&uact=8\&ved=0ahUKEwiMoNj6udPOAhXKqx4KHURhCg4QFgggMAA\&url=http%253A%252F%252Fwww.media.mit.edu%252Fspi%252FSPIPapers%252Fryder%252Fthesis.pdf\&usg=AFQjCNGsTialAqRJUC-8XRx2VTO-TpbCsg\&sig2=2QIZnMsr4VFt\_FqdZmjrow) or a [waveguide](http://www.displaydaily.com/articles/446-free-sponsored-contents/sponsored-articles/14132-waveguide-based-displays-maturing-for-augmented-reality-applications) element. The Magic Leap One [uses a special layered technique](https://venturebeat.com/2018/08/23/magic-leap-one-teardown-reveals-6-layer-display-and-video-projectors/) of a similar method of a projector with a waveguide. Headsets like the [Varjo XR-3](https://varjo.com) are a commercial grade mixed reality headset with a lot of technology packed in like eye tracking, more involved camera passthrough setups and more.

In addition to sensors like accelerometers and gyroscopes used to track head position, some of these displays use cameras to augment their visuals. By using computer vision techniques, devices like the Hololens are able to track physical objects in front of the user and augment them accordingly. By combining all of these tracking systems, these displays are able to make elements appear “holographic” since they can render different angles as the user walks around.

Upcoming advances for VR and AR are in areas like creating [varifocal displays](https://uploadvr.com/half-dome-3-prime-time/) that allow for more realistic depth cues rather than todays fixed focus displays that feel "flatter" to a user.



See also:

### SWave Photonics

[Swave Photonics](https://swave.io) - they have a small holographic chip that they hope can be utilized in AR glasses/Spatial computing devices and other areas for creating true holographic still and dynamic images

### VividQ

[VividQ](https://www.vividq.com)'s technology is not super well described on their site, but it seems to be a combination of computer generated holography for near eye displays that allows for proper focus perception.



Other Links:

* [TV Helmet](https://www.vintag.es/2019/05/tv-helmet-by-walter-pichler.html)
* [MicroOLED](https://microoled.net/) for very tiny (<10mm) but high resolution displays - primarily for near eye viewing

### Near-Eye Beyond the Headset

{% hint style="warning" %}
🤖 **[Parts of this section were generated with AI and may be incorrect]** — placeholder scaffold pending review, real examples, and images.
{% endhint %}


There are a few near-eye approaches that are a little different than the panel-plus-optics headsets in traditional headsets, and its worth breaking them out a little bit:

* **Retinal projection / Virtual Retinal Display (VRD)** — scans a low-power laser *directly onto the retina*, with no panel or screen at all. The image exists only on the back of your eye. *(To add: VRD history, current laser-beam-scanning AR efforts.)*
* **Smart contact-lens displays** — Mojo Vision and kin: a micro-display built into a contact lens. *(To add: current status, power/optics challenges.)*
* **HUDs / optical combiners** — windshield and aviation reflectors that overlay imagery on a transparent combiner. Closely related to [Pepper's Ghost](../techniques/peppers-ghost.md); decide whether it lives here or there. *(To add: automotive AR HUDs, aviation HUD lineage.)*

