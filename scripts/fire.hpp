// Time is an angle over the 20-second fabric cycle. Frequencies are integral
// so the air flow, heat and light join continuously at frame zero.
struct Torch {
    int x,y;
    double height, width, lean;
};
constexpr Torch torches[]={{59,389,89,16,1},{630,403,81,14,-3},{1829,399,75,13,-4}};
double sq(double x){return x*x;}

// Reconstruct the stone behind the baked-in flame only. Preserve ironwork.
void prepareFire(){
    for(auto [cx,cy,h,r,lean]:torches){
        for(int y=cy-142;y<cy+5;y++)for(int dx=-32;dx<=32;dx++){
            double a=ease((32-abs(dx))/13.)*ease((cy+4-y)/11.)*ease((y-cy+142)/16.);
            auto &pixel=image[y][cx+dx];
            for(int c=0;c<3;c++){
                double u=.5+dx/66.;
                double wall=(1-u)*image[y][cx-33][c]+u*image[y][cx+33][c];
                pixel[c]=round(pixel[c]+a*(wall-pixel[c]));
            }
        }
    }
}
void fire(int k,double t){
    auto [cx,cy,h,r,lean]=torches[k];
    double p=t+k*1.82;
    double gust=.59*sin(4*t-.004*cx)+.29*sin(9*p)+.12*sin(17*p);
    double heat=.45*sin(13*p)+.28*sin(23*p+.8)+.17*sin(37*p)+.10*sin(61*p);
    double height=h*(1+.19*heat+.064*sin(8*p));
    double sway=lean+gust*16;
    // Broad indirect bounce and local aureole. Each light has its own falloff.
    double brightness=.67*heat+.33*sin(7*p);
    for(int y=max(0,cy-395);y<min(H,cy+300);y++){
        double dy=y-cy+height*.41;
        double rise=(cy+4-y)/height;
        double drift=rise*sway+rise*(7*sin(8*rise-26*p)+4*sin(16*rise-39*p));
        double flicker=sin(13*rise-32*p);
        double radius=r*(1.09-.92*rise+.095*flicker+.07*sin(25*rise-56*p));
        for(int x=max(0,cx-450);x<min(W,cx+451);x++){
            double dx=x-cx-sway*.42;
            double dist=sq(dx/440)+sq(dy/340);
            if(dist>=1) continue;
            double attenuation=sq(1-dist)/(1+4*dist);
            double glow=1/(1+sq(dx/51)+sq(dy/79));
            double light=(.07+.26*brightness)*attenuation+(.085+.14*heat)*glow;
            // The deep window recess interrupts the reflected light.
            if(k==1)light*=1-.78*ease((x-677)/30.)*ease((887-x)/40.);
            auto &pixel=out[y][x];
            double warmth=light*(pixel[0]+24);
            double color[]={pixel[0]+warmth,pixel[1]+.52*warmth,pixel[2]+.19*warmth};
            if(rise>=0 && rise<1.48 && abs(x-cx)<55){
                // Three buoyant tongues. Hot gas advects upwards faster than
                // the base moves. Their tips shear and separate as they cool.
                double q=x-cx-drift;
                double density=(radius-abs(q+2*sin(q*.29+rise*20-46*p)))/5;
                for(int sign:{-1,1}){
                    double v=rise/(.48+.16*sin(23*p+sign*2.1)+.10*sin(11*p));
                    double center=sign*(.62*r+rise*13)+rise*9*sin(12*rise-33*p+sign);
                    double side=(.44*r*(1-v)-abs(q-center))/3;
                    density=max(density,side);
                }
                double flame=ease(.64+density)*ease((1.21-rise)/.22)*ease(rise*14);
                double core=ease((density+.12)*.68)*ease((1.06-rise)*1.6);
                double emission[]={255.,155+88*core,48+123*core};
                for(int c=0;c<3;c++) color[c]+=flame*(max(color[c],emission[c])-color[c]);
                // Occasional tiny cinders, glowing briefly as they rise.
                for(int i=0;i<2;i++){
                    double age=fmod((3+i)*t/tau+.31*k+.47*i,1.);
                    double ember=ease(age*9)*ease((1-age)*2.4);
                    double d=sq((q-9*sin(5*age+2*i)-12*age)/1.45)+sq((rise-.65-.86*age)*h/2.5);
                    double spark=ember*178/sq(1+d);
                    color[0]+=spark;color[1]+=.55*spark;color[2]+=.13*spark;
                }
            }
            for(int c=0;c<3;c++) pixel[c]=clamp(int(color[c]+.5),0,255);
        }
    }
}
